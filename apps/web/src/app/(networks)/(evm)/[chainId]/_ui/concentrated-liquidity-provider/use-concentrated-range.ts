'use client'

import { useMemo } from 'react'
import { Bound } from 'src/lib/constants'
import {
  getTickLimits,
  getTickToPrice,
  resolveRangeTick,
} from 'src/lib/pool/cl'
import type { Price } from 'sushi'
import { type EvmCurrency, TickMath } from 'sushi/evm'
import type { RangeState } from './state'

/** The key a range is stored under: ticks only mean anything in their pool. */
export function getRangePairKey(
  currency0: EvmCurrency | undefined,
  currency1: EvmCurrency | undefined,
): string | undefined {
  return currency0 && currency1 ? `${currency0.id}:${currency1.id}` : undefined
}

/** The stored range if it's for this pair; one for another pair is none. */
export function getOwnRange(
  range: RangeState | undefined,
  currency0: EvmCurrency | undefined,
  currency1: EvmCurrency | undefined,
): RangeState | undefined {
  const pair = getRangePairKey(currency0, currency1)
  return range && pair && range.pair === pair ? range : undefined
}

interface UseConcentratedRangeParams<TCurrency extends EvmCurrency> {
  /** The pool's currencies, sorted. */
  currency0: TCurrency | undefined
  currency1: TCurrency | undefined
  /** The pool's current price of currency0 in currency1. */
  price: Price<TCurrency, TCurrency> | undefined
  tickSpacing: number | undefined
  /** An existing position's ticks, which override the form's range. */
  existingTicks?: { tickLower: number; tickUpper: number } | undefined
  /** The form's range, as `useConcentratedMintState` gives it. */
  range: RangeState | undefined
}

export interface ConcentratedRange<TCurrency extends EvmCurrency> {
  /** Lower is always the smaller tick. */
  ticks: {
    [Bound.LOWER]: number | undefined
    [Bound.UPPER]: number | undefined
  }
  tickSpaceLimits: ReturnType<typeof getTickLimits>
  ticksAtLimit: { [Bound.LOWER]: boolean; [Bound.UPPER]: boolean }
  /** Prices of currency0 in currency1 at the ticks. */
  pricesAtTicks: {
    [Bound.LOWER]: Price<TCurrency, TCurrency> | undefined
    [Bound.UPPER]: Price<TCurrency, TCurrency> | undefined
  }
  invalidRange: boolean
  outOfRange: boolean
}

/**
 * Resolve the form's range at the pool's tick spacing.
 */
export function useConcentratedRange<TCurrency extends EvmCurrency>({
  currency0,
  currency1,
  price,
  tickSpacing,
  existingTicks,
  range,
}: UseConcentratedRangeParams<TCurrency>): ConcentratedRange<TCurrency> {
  const tickSpaceLimits = useMemo(
    () => getTickLimits(tickSpacing),
    [tickSpacing],
  )

  const ownRange = getOwnRange(range, currency0, currency1)
  const storedLower = ownRange?.[Bound.LOWER]
  const storedUpper = ownRange?.[Bound.UPPER]

  const existingTickLower = existingTicks?.tickLower
  const existingTickUpper = existingTicks?.tickUpper
  const ticks = {
    [Bound.LOWER]:
      existingTickLower ??
      resolveRangeTick(storedLower, Bound.LOWER, tickSpacing),
    [Bound.UPPER]:
      existingTickUpper ??
      resolveRangeTick(storedUpper, Bound.UPPER, tickSpacing),
  }
  const { [Bound.LOWER]: tickLower, [Bound.UPPER]: tickUpper } = ticks

  const ticksAtLimit = useMemo(
    () => ({
      [Bound.LOWER]:
        tickLower !== undefined && tickLower === tickSpaceLimits[Bound.LOWER],
      [Bound.UPPER]:
        tickUpper !== undefined && tickUpper === tickSpaceLimits[Bound.UPPER],
    }),
    [tickLower, tickUpper, tickSpaceLimits],
  )

  const invalidRange = Boolean(
    typeof tickLower === 'number' &&
      typeof tickUpper === 'number' &&
      tickLower >= tickUpper,
  )

  const pricesAtTicks = useMemo(
    () => ({
      [Bound.LOWER]: getTickToPrice(currency0, currency1, tickLower),
      [Bound.UPPER]: getTickToPrice(currency0, currency1, tickUpper),
    }),
    [currency0, currency1, tickLower, tickUpper],
  )
  const { [Bound.LOWER]: lowerPrice, [Bound.UPPER]: upperPrice } = pricesAtTicks

  const outOfRange = Boolean(
    !invalidRange &&
      price &&
      lowerPrice &&
      upperPrice &&
      (price.lt(lowerPrice) || price.gt(upperPrice)),
  )

  return {
    ticks,
    tickSpaceLimits,
    ticksAtLimit,
    pricesAtTicks,
    invalidRange,
    outOfRange,
  }
}

/**
 * Which currencies a range takes at the pool price: none of currency0 at or
 * above the upper tick, none of currency1 at or below the lower one.
 */
export function getDepositsDisabled({
  sqrtRatioX96,
  tickLower,
  tickUpper,
}: {
  sqrtRatioX96: bigint | undefined
  tickLower: number | undefined
  tickUpper: number | undefined
}): { deposit0Disabled: boolean; deposit1Disabled: boolean } {
  return {
    deposit0Disabled:
      sqrtRatioX96 !== undefined &&
      typeof tickUpper === 'number' &&
      sqrtRatioX96 >= TickMath.getSqrtRatioAtTick(tickUpper),
    deposit1Disabled:
      sqrtRatioX96 !== undefined &&
      typeof tickLower === 'number' &&
      sqrtRatioX96 <= TickMath.getSqrtRatioAtTick(tickLower),
  }
}
