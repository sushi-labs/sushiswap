'use client'

import { useMemo } from 'react'
import {
  getDensityChartData,
  processActiveLiquidity,
} from 'src/lib/pool/cl/active-liquidity'
import {
  sushiSwapV4CurrencySortsBefore,
  sushiSwapV4TickToPrice,
} from 'src/lib/pool/v4/sdk'
import type { EvmCurrency, SushiSwapV4ChainId } from 'sushi/evm'
import type { Hex } from 'viem'
import { useV4PoolSlot0, useV4PoolTicks } from './use-v4-pool-state'
import { getV4TickWordRange, getV4TickWordRangeBounds } from './v4-pool-math'

interface UseV4PoolDensityChartDataParams {
  chainId: SushiSwapV4ChainId
  poolId: Hex
  token0: EvmCurrency
  token1: EvmCurrency
  scope: 'range' | 'depth'
}

interface V4PoolDensityChartData {
  series: ReturnType<typeof getDensityChartData> | undefined
  currentPrice: number | null
  isLoading: boolean
  error: Error | null
}

/** Liquidity density around the current price, plus the current price itself. */
export function useV4PoolDensityChartData({
  chainId,
  poolId,
  token0,
  token1,
  scope,
}: UseV4PoolDensityChartDataParams): V4PoolDensityChartData {
  const slot0 = useV4PoolSlot0({ chainId, poolId })
  const currentTick = slot0.data?.tick
  const tickSpacing = slot0.data?.tickSpacing
  const wordRange = useMemo(
    () =>
      scope === 'range' && tickSpacing && currentTick !== undefined
        ? getV4TickWordRange(tickSpacing, currentTick)
        : undefined,
    [scope, tickSpacing, currentTick],
  )
  const ticks = useV4PoolTicks({
    chainId,
    poolId,
    tickSpacing,
    wordRange,
    enabled: slot0.data?.isInitialized === true,
  })

  const series = useMemo(() => {
    if (!slot0.data || !ticks.data) return undefined

    const { tick, liquidity, tickSpacing } = slot0.data
    if (ticks.data.length === 0 && (!wordRange || liquidity === 0n)) return []

    const chartTicks = ticks.data.map(({ tick, liquidityNet }) => ({
      tickIdx: tick,
      liquidityNet,
    }))

    if (wordRange) {
      // Active liquidity may span the whole window with both real ticks outside it.
      const [lowerTick, upperTick] = getV4TickWordRangeBounds(
        tickSpacing,
        wordRange,
      )
      if (chartTicks[0]?.tickIdx !== lowerTick) {
        chartTicks.unshift({ tickIdx: lowerTick, liquidityNet: 0n })
      }
      if (chartTicks.at(-1)?.tickIdx !== upperTick) {
        chartTicks.push({ tickIdx: upperTick, liquidityNet: 0n })
      }
    }

    const processed = processActiveLiquidity({
      token0,
      token1,
      activeTick: tick,
      liquidity,
      ticks: chartTicks,
    })
    if (!processed) return []

    const points = getDensityChartData(
      processed,
      sushiSwapV4CurrencySortsBefore(token1, token0),
    )
    const end = points.at(-1)
    // The chart extends its last step to the right edge when zoomed out.
    if (wordRange && end) end.activeLiquidity = 0
    return points
  }, [slot0.data, ticks.data, token0, token1, wordRange])

  const currentPrice = useMemo(() => {
    if (!slot0.data?.isInitialized) return null

    return Number.parseFloat(
      sushiSwapV4TickToPrice(token0, token1, slot0.data.tick).toSignificant(8),
    )
  }, [slot0.data, token0, token1])

  return {
    series,
    currentPrice,
    isLoading: slot0.isLoading || ticks.isLoading,
    // A failed refetch keeps the chart it already has
    error:
      slot0.data && ticks.data ? null : (slot0.error ?? ticks.error ?? null),
  }
}
