'use client'

import type { V3Pool } from '@sushiswap/graph-client/data-api'
import type { ReactElement } from 'react'
import { useConcentratedLiquidityPool } from 'src/lib/wagmi/hooks/pools/hooks/use-concentrated-liquidity-pool'
import { useDensityChartData } from '~evm/[chainId]/_ui/liquidity-chart-range-input/hooks'
import { LiquidityDepthChart } from '~evm/[chainId]/pool/_ui/liquidity-depth-chart'

export function LiquidityDepthWidget({ pool }: { pool: V3Pool }): ReactElement {
  const { chainId, token0, token1, swapFee } = pool
  const params = {
    chainId,
    token0,
    token1,
    feeAmount: swapFee * 1_000_000,
  }
  const { data: livePool, isLoading: isPoolLoading } =
    useConcentratedLiquidityPool(params)
  const { data: series, isLoading: isDensityLoading } =
    useDensityChartData(params)
  const currentPrice = livePool
    ? Number.parseFloat(livePool.priceOf(token0).toSignificant(8))
    : undefined

  return (
    <LiquidityDepthChart
      isLoading={isPoolLoading || isDensityLoading}
      series={series}
      currentPrice={currentPrice}
      token0={token0}
      token1={token1}
    />
  )
}
