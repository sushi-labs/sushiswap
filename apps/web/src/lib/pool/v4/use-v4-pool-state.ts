'use client'

import { type UseQueryResult, useQuery } from '@tanstack/react-query'
import { readContracts } from '@wagmi/core'
import ms from 'ms'
import {
  computeSushiSwapV4PoolId,
  decodeSushiSwapV4CLPoolParameters,
  type SushiSwapV4PoolKey,
} from 'src/lib/pool/v4/sdk'
import {
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_TICK_LENS,
  type SushiSwapV4ChainId,
  sushiSwapV4CLPoolManagerAbi_getLiquidity,
  sushiSwapV4CLPoolManagerAbi_getPoolBitmapInfo,
  sushiSwapV4CLPoolManagerAbi_getSlot0,
  sushiSwapV4CLPoolManagerAbi_poolIdToPoolKey,
  sushiSwapV4CLTickLensAbi_getPopulatedTicksInWord,
} from 'sushi/evm'
import type { Hex } from 'viem'
import { useConfig } from 'wagmi'
import {
  getV4TickBitmapWords,
  type V4PopulatedTick,
  type V4TickWordRange,
} from './v4-pool-math'

// Calldata bytes per multicall; the bitmap scan reads up to ~7k words for tick spacing 1
const TICK_SCAN_BATCH_SIZE = 2 ** 15

interface UseV4PoolStateParams {
  chainId: SushiSwapV4ChainId
  poolId: Hex
  enabled?: boolean
}

export interface V4PoolSlot0 {
  sqrtPriceX96: bigint
  tick: number
  liquidity: bigint
  tickSpacing: number
  /** As the pool manager stores it: native is the zero address. */
  poolKey: SushiSwapV4PoolKey
  /** An uninitialized pool has no stored key and no price. */
  isInitialized: boolean
}

/** The pool's key, current price, active liquidity and tick spacing. */
export function useV4PoolSlot0({
  chainId,
  poolId,
  enabled = true,
}: UseV4PoolStateParams): UseQueryResult<V4PoolSlot0> {
  const config = useConfig()

  return useQuery({
    queryKey: ['useV4PoolSlot0', { chainId, poolId }],
    queryFn: async (): Promise<V4PoolSlot0> => {
      const manager = SUSHISWAP_V4_CL_POOL_MANAGER[chainId]

      const [key, slot0, liquidity] = await readContracts(config, {
        allowFailure: false,
        contracts: [
          {
            chainId,
            address: manager,
            abi: sushiSwapV4CLPoolManagerAbi_poolIdToPoolKey,
            functionName: 'poolIdToPoolKey',
            args: [poolId],
          },
          {
            chainId,
            address: manager,
            abi: sushiSwapV4CLPoolManagerAbi_getSlot0,
            functionName: 'getSlot0',
            args: [poolId],
          },
          {
            chainId,
            address: manager,
            abi: sushiSwapV4CLPoolManagerAbi_getLiquidity,
            functionName: 'getLiquidity',
            args: [poolId],
          },
        ],
      })

      const [sqrtPriceX96, tick] = slot0
      const [currency0, currency1, hooks, poolManager, fee, parameters] = key
      const poolKey = {
        currency0,
        currency1,
        hooks,
        poolManager,
        fee,
        parameters,
      }
      const isInitialized = sqrtPriceX96 !== 0n
      if (
        isInitialized &&
        (poolManager.toLowerCase() !== manager.toLowerCase() ||
          computeSushiSwapV4PoolId(poolKey) !== poolId.toLowerCase())
      ) {
        throw new Error('The onchain pool key does not match the pool ID.')
      }

      return {
        sqrtPriceX96,
        tick,
        liquidity,
        tickSpacing: decodeSushiSwapV4CLPoolParameters(parameters).tickSpacing,
        poolKey,
        isInitialized,
      }
    },
    refetchInterval: ms('10s'),
    enabled,
  })
}

/** Initialized ticks, sorted ascending, within a chart window or the full pool. */
export function useV4PoolTicks({
  chainId,
  poolId,
  tickSpacing,
  wordRange,
  enabled = true,
}: UseV4PoolStateParams & {
  tickSpacing: number | undefined
  wordRange?: V4TickWordRange
}): UseQueryResult<V4PopulatedTick[]> {
  const config = useConfig()

  return useQuery({
    queryKey: [
      'useV4PoolTicks',
      { chainId, poolId, tickSpacing },
      wordRange ?? 'full',
    ],
    queryFn: async (): Promise<V4PopulatedTick[]> => {
      if (!tickSpacing) throw new Error('tickSpacing is required')

      const words = getV4TickBitmapWords(tickSpacing, wordRange)
      const bitmaps = await readContracts(config, {
        allowFailure: false,
        batchSize: TICK_SCAN_BATCH_SIZE,
        contracts: words.map(
          (word) =>
            ({
              chainId,
              address: SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
              abi: sushiSwapV4CLPoolManagerAbi_getPoolBitmapInfo,
              functionName: 'getPoolBitmapInfo',
              args: [poolId, word],
            }) as const,
        ),
      })

      const populatedWords = words.filter((_, i) => bitmaps[i] !== 0n)
      if (populatedWords.length === 0) return []

      const populatedTicks = await readContracts(config, {
        allowFailure: false,
        batchSize: TICK_SCAN_BATCH_SIZE,
        contracts: populatedWords.map(
          (word) =>
            ({
              chainId,
              address: SUSHISWAP_V4_CL_TICK_LENS[chainId],
              abi: sushiSwapV4CLTickLensAbi_getPopulatedTicksInWord,
              functionName: 'getPopulatedTicksInWord',
              args: [poolId, word],
            }) as const,
        ),
      })

      return populatedTicks
        .flat()
        .map(({ tick, liquidityNet }) => ({ tick, liquidityNet }))
        .sort((a, b) => a.tick - b.tick)
    },
    // The full scan is mounted only by the depth tab. Refresh externally added
    // or removed liquidity while the chart is open.
    staleTime: ms('1m'),
    refetchInterval: ms('1m'),
    enabled: Boolean(enabled && tickSpacing),
  })
}
