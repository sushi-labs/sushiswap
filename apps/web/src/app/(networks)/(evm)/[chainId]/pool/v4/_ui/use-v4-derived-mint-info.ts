'use client'

import { useMemo } from 'react'
import {
  decodeSushiSwapV4CLPoolParameters,
  SushiSwapV4Pool,
  type SushiSwapV4PoolKey,
  SushiSwapV4Position,
  sortSushiSwapV4Currencies,
} from 'src/lib/pool/v4/sdk'
import { Price } from 'sushi'
import { type EvmCurrency, encodeSqrtRatioX96, TickMath } from 'sushi/evm'
import {
  useConcentratedMintActionHandlers,
  useConcentratedMintState,
} from '~evm/[chainId]/_ui/concentrated-liquidity-provider'
import {
  type DerivedConcentratedMint,
  useDerivedConcentratedMint,
} from '~evm/[chainId]/_ui/concentrated-liquidity-provider/use-derived-concentrated-mint'

interface UseV4DerivedMintInfoParams {
  currencyA: EvmCurrency | undefined
  currencyB: EvmCurrency | undefined
  pool: SushiSwapV4Pool | null | undefined
  isPoolLoading: boolean
  poolKey?: SushiSwapV4PoolKey
  existingPosition?: SushiSwapV4Position | undefined
}

export interface V4DerivedMintInfo
  extends DerivedConcentratedMint<EvmCurrency, SushiSwapV4Position> {
  /** The pool's currencies in contract order. */
  currency0: EvmCurrency | undefined
  currency1: EvmCurrency | undefined
  /** The current onchain pool, when initialized. */
  pool: SushiSwapV4Pool | null | undefined
  /** The onchain pool or its starting-price counterpart for a first mint. */
  poolForPosition: SushiSwapV4Pool | null | undefined
  createPool: boolean
  startPriceValue: string
  onStartPriceInput(value: string): void
  invalidStartPrice: boolean
  tickSpacing: number | undefined
  /** Whether currencyA is currency1, so typed prices are of currency1. */
  invertPrice: boolean
  isLoading: boolean
}

/**
 * Derives the range, amounts and position a V4 mint or increase would
 * produce from the concentrated liquidity form state, as V3's
 * `useConcentratedDerivedMintInfo` does.
 */
export function useV4DerivedMintInfo({
  currencyA,
  currencyB,
  pool,
  isPoolLoading,
  poolKey,
  existingPosition,
}: UseV4DerivedMintInfoParams): V4DerivedMintInfo {
  const createPool = !isPoolLoading && pool === null && poolKey !== undefined
  const [currency0, currency1] = useMemo(() => {
    if (pool) return [pool.currency0, pool.currency1]
    if (createPool && currencyA && currencyB) {
      return sortSushiSwapV4Currencies(currencyA, currencyB)
    }
    return [undefined, undefined]
  }, [pool, createPool, currencyA, currencyB])
  const tickSpacing =
    pool?.tickSpacing ??
    (createPool
      ? decodeSushiSwapV4CLPoolParameters(poolKey.parameters).tickSpacing
      : undefined)
  const invertPrice = Boolean(
    currencyA && currency0 && !currencyA.isSame(currency0),
  )

  const { startPriceTypedValue, startPriceCurrencies } =
    useConcentratedMintState()
  const { onStartPriceInput } = useConcentratedMintActionHandlers()
  const [typedBase, typedQuote] = startPriceCurrencies ?? []
  const isTypedDirect =
    currencyA?.id === typedBase && currencyB?.id === typedQuote
  const isTypedReverse =
    currencyB?.id === typedBase && currencyA?.id === typedQuote
  const startPrice = useMemo(() => {
    if (!currencyA || !currencyB) return undefined
    if (isTypedDirect)
      return Price.tryFromHuman(currencyA, currencyB, startPriceTypedValue)
    if (isTypedReverse)
      return Price.tryFromHuman(currencyB, currencyA, startPriceTypedValue)
    return undefined
  }, [
    currencyA,
    currencyB,
    isTypedDirect,
    isTypedReverse,
    startPriceTypedValue,
  ])

  const poolForPosition = useMemo(() => {
    if (!createPool || !currency0 || !currency1 || !startPrice?.numerator)
      return pool
    const price = currency0.isSame(startPrice.base)
      ? startPrice
      : startPrice.invert()
    const sqrtRatioX96 = encodeSqrtRatioX96(price.numerator, price.denominator)
    if (
      sqrtRatioX96 < TickMath.MIN_SQRT_RATIO ||
      sqrtRatioX96 >= TickMath.MAX_SQRT_RATIO
    ) {
      return undefined
    }
    return SushiSwapV4Pool.fromPoolKey({
      poolKey,
      currencies: [currency0, currency1],
      sqrtRatioX96,
      liquidity: 0n,
      tickCurrent: TickMath.getTickAtSqrtRatio(sqrtRatioX96),
    })
  }, [createPool, currency0, currency1, pool, poolKey, startPrice])

  const derived = useDerivedConcentratedMint({
    currencyA,
    currencyB,
    currency0,
    currency1,
    invertPrice,
    pool: poolForPosition,
    poolPrice: poolForPosition?.currency0Price,
    tickSpacing,
    positions: SushiSwapV4Position,
    existingPosition,
  })

  return {
    ...derived,
    currency0,
    currency1,
    pool,
    poolForPosition,
    createPool,
    startPriceValue: isTypedDirect
      ? startPriceTypedValue
      : isTypedReverse && startPrice?.numerator
        ? startPrice.invert().toSignificant(18)
        : '',
    onStartPriceInput(value) {
      if (currencyA && currencyB) {
        onStartPriceInput(value, [currencyA.id, currencyB.id])
      }
    },
    invalidStartPrice: Boolean(
      createPool &&
        (isTypedDirect || isTypedReverse) &&
        startPriceTypedValue &&
        !poolForPosition,
    ),
    tickSpacing,
    invertPrice,
    isLoading: isPoolLoading,
  }
}
