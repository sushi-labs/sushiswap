'use client'

import {
  hydrateV4Pool,
  type RawV4Pool,
  type V4Position,
} from '@sushiswap/graph-client/data-api'
import { useMemo } from 'react'
import {
  computeSushiSwapV4PoolId,
  SushiSwapV4Pool,
  type SushiSwapV4PoolKey,
} from 'src/lib/pool/v4/sdk'
import type { EvmCurrency, SushiSwapV4ChainId } from 'sushi/evm'
import type { Hex } from 'viem'
import { useV4PoolSlot0, type V4PoolSlot0 } from './use-v4-pool-state'
import {
  getV4CreationPoolKey,
  type V4PoolCreationParams,
} from './v4-pool-creation'

interface UseV4PoolResult {
  /** Last readable pool state, or null if it was uninitialized. */
  data: SushiSwapV4Pool | null | undefined
  isLoading: boolean
  /** A failed read can coexist with cached data. Require a healthy read for writes. */
  error: Error | null
}

function resolveV4Pool(
  slot0: V4PoolSlot0 | undefined,
  getCurrencies: () => [EvmCurrency, EvmCurrency] | undefined,
  isLoading: boolean,
  error: Error | null,
): UseV4PoolResult {
  if (!slot0) return { data: undefined, isLoading, error }
  if (!slot0.isInitialized) return { data: null, isLoading: false, error }

  try {
    const currencies = getCurrencies()
    if (!currencies) return { data: undefined, isLoading: false, error }

    return {
      data: SushiSwapV4Pool.fromPoolKey({
        poolKey: slot0.poolKey,
        currencies,
        sqrtRatioX96: slot0.sqrtPriceX96,
        liquidity: slot0.liquidity,
        tickCurrent: slot0.tick,
      }),
      isLoading: false,
      error,
    }
  } catch (error) {
    return {
      data: undefined,
      isLoading: false,
      error: error instanceof Error ? error : new Error('Invalid V4 pool'),
    }
  }
}

/** Resolve the selected pool before offering to initialize it or mint to it. */
export function useV4PoolForCreation({
  chainId,
  currencyA,
  currencyB,
  feeConfig,
  hook,
}: V4PoolCreationParams): UseV4PoolResult & {
  poolKey: SushiSwapV4PoolKey | undefined
  poolId: Hex | undefined
} {
  const { poolKey, poolId } = useMemo(() => {
    const poolKey = getV4CreationPoolKey({
      chainId,
      currencyA,
      currencyB,
      feeConfig,
      hook,
    })
    return {
      poolKey,
      poolId: poolKey ? computeSushiSwapV4PoolId(poolKey) : undefined,
    }
  }, [chainId, currencyA, currencyB, feeConfig, hook])
  const slot0 = useV4PoolSlot0({
    chainId,
    poolId: poolId ?? '0x',
    enabled: Boolean(poolId),
  })

  return useMemo(
    () => ({
      poolKey,
      poolId,
      ...resolveV4Pool(
        slot0.data,
        () => (currencyA && currencyB ? [currencyA, currencyB] : undefined),
        slot0.isLoading,
        slot0.error,
      ),
    }),
    [
      currencyA,
      currencyB,
      poolId,
      poolKey,
      slot0.data,
      slot0.error,
      slot0.isLoading,
    ],
  )
}

/** An initialized pool by ID, with its currencies hydrated from its key. */
export function useV4PoolById({
  chainId,
  poolId,
  rawPool,
}: {
  chainId: SushiSwapV4ChainId
  poolId: Hex
  rawPool: RawV4Pool
}): UseV4PoolResult {
  const slot0 = useV4PoolSlot0({ chainId, poolId })

  return useMemo(() => {
    return resolveV4Pool(
      slot0.data,
      () => {
        const { token0, token1 } = hydrateV4Pool(rawPool)
        return [token0, token1]
      },
      slot0.isLoading,
      slot0.error,
    )
  }, [rawPool, slot0.data, slot0.error, slot0.isLoading])
}

/** The current pool price for a position, using the indexed token metadata. */
export function useV4PositionPool({
  position: { chainId, pool },
  token0,
  token1,
}: {
  position: V4Position
  token0: EvmCurrency
  token1: EvmCurrency
}): UseV4PoolResult {
  const slot0 = useV4PoolSlot0({ chainId, poolId: pool.poolId })
  return useMemo(
    () =>
      resolveV4Pool(
        slot0.data,
        () => [token0, token1],
        slot0.isLoading,
        slot0.error,
      ),
    [token0, token1, slot0.data, slot0.isLoading, slot0.error],
  )
}
