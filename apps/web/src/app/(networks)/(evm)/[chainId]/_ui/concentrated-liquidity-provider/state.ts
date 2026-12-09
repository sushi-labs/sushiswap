import { Bound, Field } from 'src/lib/constants'

import type { PriceRange, RangeTick } from 'src/lib/pool/cl'

/** A range, as pool ticks, for the pair whose key is `pair`. */
interface RangeState {
  pair: string
  [Bound.LOWER]: RangeTick | undefined
  [Bound.UPPER]: RangeTick | undefined
  /** The preset that set the range, at a tick spacing, until anything else changes it. */
  preset: RangePreset | undefined
}

interface RangePreset {
  value: PriceRange
  tickSpacing: number
}

type FullRange = true

interface ConcentratedLiquidityState {
  independentField: Field
  independentRangeField: Bound
  typedValue: string
  startPriceTypedValue: string
  startPriceCurrencies?: readonly [base: string, quote: string]
  range: RangeState | undefined
  leftRangeTypedValue: string | FullRange
  rightRangeTypedValue: string | FullRange
  weightLockedCurrencyBase: number | undefined
}

type ConcentratedLiquidityAction =
  | { type: 'resetMintState' }
  | { type: 'typeLeftRangeInput'; typedValue: string }
  | {
      type: 'typeInput'
      field: Field
      typedValue: string
      noLiquidity: boolean
    }
  | { type: 'typeRightRangeInput'; typedValue: string }
  | { type: 'setFullRange' }
  | {
      type: 'typeStartPriceInput'
      typedValue: string
      currencies?: readonly [base: string, quote: string]
    }
  | {
      type: 'setRangeBound'
      pair: string
      bound: Bound
      tick: RangeTick | undefined
    }
  | {
      type: 'setRange'
      pair: string
      lower: RangeTick | undefined
      upper: RangeTick | undefined
      preset: RangePreset | undefined
    }
  | { type: 'setWeightLockedCurrencyBase'; value: number | undefined }
  | { type: 'setIndependentRangeField'; value: Bound }

const initialConcentratedLiquidityState: ConcentratedLiquidityState = {
  independentField: Field.CURRENCY_A,
  independentRangeField: Bound.LOWER,
  typedValue: '',
  startPriceTypedValue: '',
  range: undefined,
  leftRangeTypedValue: '',
  rightRangeTypedValue: '',
  weightLockedCurrencyBase: undefined,
}

function concentratedLiquidityReducer(
  state: ConcentratedLiquidityState,
  action: ConcentratedLiquidityAction,
): ConcentratedLiquidityState {
  switch (action.type) {
    case 'resetMintState':
      return initialConcentratedLiquidityState
    case 'setFullRange':
      return { ...state, leftRangeTypedValue: true, rightRangeTypedValue: true }
    case 'typeStartPriceInput':
      return {
        ...state,
        startPriceTypedValue: action.typedValue,
        startPriceCurrencies: action.currencies,
      }
    case 'setRangeBound': {
      // A range for another pair doesn't carry over
      const range =
        state.range?.pair === action.pair
          ? state.range
          : emptyRange(action.pair)
      return {
        ...state,
        range: {
          ...range,
          [action.bound]: action.tick,
          preset: undefined,
        },
      }
    }
    case 'setRange':
      return {
        ...state,
        range: {
          ...emptyRange(action.pair),
          [Bound.LOWER]: action.lower,
          [Bound.UPPER]: action.upper,
          preset: action.preset,
        },
      }
    case 'typeLeftRangeInput':
      return { ...state, leftRangeTypedValue: action.typedValue }
    case 'typeRightRangeInput':
      return { ...state, rightRangeTypedValue: action.typedValue }
    case 'typeInput':
      return {
        ...state,
        independentField: action.field,
        typedValue: action.typedValue,
      }
    case 'setWeightLockedCurrencyBase':
      return { ...state, weightLockedCurrencyBase: action.value }
    case 'setIndependentRangeField':
      return { ...state, independentRangeField: action.value }
  }
}

function emptyRange(pair: string): RangeState {
  return {
    pair,
    [Bound.LOWER]: undefined,
    [Bound.UPPER]: undefined,
    preset: undefined,
  }
}

export {
  type ConcentratedLiquidityAction,
  type ConcentratedLiquidityState,
  concentratedLiquidityReducer,
  initialConcentratedLiquidityState,
  type RangePreset,
  type RangeState,
}
