'use client'

import { useCallback, useMemo } from 'react'
import { Bound } from 'src/lib/constants'
import {
  getMultiplierRangeTicks,
  getSingleSidedRangeTick,
  getTickLimits,
  PRICE_RANGE_MULTIPLIERS,
  PriceRange,
  parsePriceTick,
  type RangeTick,
  stepRangeTick,
} from 'src/lib/pool/cl'
import type { EvmCurrency } from 'sushi/evm'
import { useConcentratedMintActionHandlers, useConcentratedMintState } from '.'
import {
  getDepositsDisabled,
  getOwnRange,
  getRangePairKey,
} from './use-concentrated-range'

interface UseRangeInputParams {
  /** The pool's currencies, sorted. */
  currency0: EvmCurrency | undefined
  currency1: EvmCurrency | undefined
  /** Whether prices show as of currency1, so its min sets the upper tick. */
  invertPrice: boolean
  tickSpacing: number | undefined
  /** The pool's current tick. */
  tickCurrent: number | undefined
  sqrtRatioX96: bigint | undefined
  /** The range's ticks, as `useConcentratedRange` gives them. */
  ticks: {
    [Bound.LOWER]?: number | undefined
    [Bound.UPPER]?: number | undefined
  }
}

export interface RangeInput {
  /** The ticks of the displayed min and max prices. */
  minTick: number | undefined
  maxTick: number | undefined
  /** Sets the min or max from a typed price; '' clears it, and invalid input does nothing. */
  setMinPrice(value: string): void
  setMaxPrice(value: string): void
  /**
   * Steps the min or max by one tick spacing, up or down in price. Returns
   * nothing, as `PriceBlock` steppers that set the range themselves do.
   */
  stepMin(direction: 1 | -1): undefined
  stepMax(direction: 1 | -1): undefined
  /** The preset that set the range, until anything else changed it. */
  preset: PriceRange | undefined
  /** Sets the range a preset gives at the current price. */
  applyPreset(preset: PriceRange): void
  canApplyPreset(preset: PriceRange): boolean
  /** Sets or clears the range ticks. */
  setRange(lower: RangeTick | undefined, upper: RangeTick | undefined): void
}

/**
 * The concentrated liquidity form's range inputs, in displayed prices. The
 * range is stored as pool ticks, so switching the displayed currency preserves it.
 */
export function useRangeInput({
  currency0,
  currency1,
  invertPrice,
  tickSpacing,
  tickCurrent,
  sqrtRatioX96,
  ticks,
}: UseRangeInputParams): RangeInput {
  const { range } = useConcentratedMintState()
  const { setRange: setStoredRange, setRangeBound } =
    useConcentratedMintActionHandlers()

  const pair = getRangePairKey(currency0, currency1)
  const ownRange = getOwnRange(range, currency0, currency1)
  // A preset is of the pool it was applied to, so only for its tick spacing
  let preset =
    ownRange?.preset && ownRange.preset.tickSpacing === tickSpacing
      ? ownRange.preset.value
      : undefined
  if (
    preset === PriceRange.TOKEN_0_ONLY ||
    preset === PriceRange.TOKEN_1_ONLY
  ) {
    const { deposit0Disabled, deposit1Disabled } = getDepositsDisabled({
      sqrtRatioX96,
      tickLower: ticks[Bound.LOWER],
      tickUpper: ticks[Bound.UPPER],
    })
    // Leave the ticks in place if the market moves into the range.
    if (
      preset === PriceRange.TOKEN_0_ONLY ? !deposit1Disabled : !deposit0Disabled
    )
      preset = undefined
  }
  // A higher price of currency1 is a lower tick
  const minBound = invertPrice ? Bound.UPPER : Bound.LOWER
  const maxBound = invertPrice ? Bound.LOWER : Bound.UPPER
  const minTick = ticks[minBound]
  const maxTick = ticks[maxBound]

  const setBound = useCallback(
    (bound: Bound, tick: RangeTick | undefined) => {
      if (pair) setRangeBound(pair, bound, tick)
    },
    [pair, setRangeBound],
  )

  const setPrice = useCallback(
    (bound: Bound, value: string) => {
      if (value === '') return setBound(bound, undefined)
      const [base, quote] = invertPrice
        ? [currency1, currency0]
        : [currency0, currency1]
      const tick = parsePriceTick(base, quote, value)
      if (tick !== undefined) setBound(bound, tick)
    },
    [setBound, invertPrice, currency0, currency1],
  )

  const setRange = useCallback(
    (
      lower: RangeTick | undefined,
      upper: RangeTick | undefined,
      preset?: PriceRange,
    ) => {
      if (!pair) return
      setStoredRange(
        pair,
        lower,
        upper,
        preset !== undefined && tickSpacing
          ? { value: preset, tickSpacing }
          : undefined,
      )
    },
    [pair, setStoredRange, tickSpacing],
  )

  const step = useCallback(
    (bound: Bound, tick: number | undefined, direction: 1 | -1): undefined => {
      const next = stepRangeTick(
        tick,
        tickCurrent,
        tickSpacing,
        direction,
        invertPrice,
      )
      // Nothing to step from leaves the bound as it is
      if (next !== undefined) setBound(bound, next)
      return undefined
    },
    [setBound, tickCurrent, tickSpacing, invertPrice],
  )

  const getPresetRange = useCallback(
    (preset: PriceRange): [RangeTick, RangeTick] | undefined => {
      if (!pair || !tickSpacing) return
      if (preset === PriceRange.FULL_RANGE) return [true, true]
      if (tickCurrent === undefined) return

      if (
        preset === PriceRange.TOKEN_0_ONLY ||
        preset === PriceRange.TOKEN_1_ONLY
      ) {
        const token0Only = preset === PriceRange.TOKEN_0_ONLY
        const limits = getTickLimits(tickSpacing)
        const tick = getSingleSidedRangeTick(
          tickCurrent,
          tickSpacing,
          token0Only ? 'above' : 'below',
        )
        if (tick === limits[token0Only ? Bound.UPPER : Bound.LOWER]) return
        return token0Only ? [tick, true] : [true, tick]
      }

      const multiplier = PRICE_RANGE_MULTIPLIERS.find(
        ({ value }) => value === preset,
      )?.multiplier
      if (multiplier)
        return getMultiplierRangeTicks(tickCurrent, multiplier, tickSpacing)
    },
    [pair, tickCurrent, tickSpacing],
  )

  const applyPreset = useCallback(
    (preset: PriceRange) => {
      const range = getPresetRange(preset)
      if (range) setRange(...range, preset)
    },
    [getPresetRange, setRange],
  )

  return useMemo(
    () => ({
      minTick,
      maxTick,
      setMinPrice: (value) => setPrice(minBound, value),
      setMaxPrice: (value) => setPrice(maxBound, value),
      stepMin: (direction) => step(minBound, minTick, direction),
      stepMax: (direction) => step(maxBound, maxTick, direction),
      preset,
      applyPreset,
      canApplyPreset: (preset) => getPresetRange(preset) !== undefined,
      setRange,
    }),
    [
      minTick,
      maxTick,
      minBound,
      maxBound,
      setPrice,
      step,
      applyPreset,
      getPresetRange,
      setRange,
      preset,
    ],
  )
}
