import type { SushiSwapV4Position } from 'src/lib/pool/v4/sdk'
import { Amount, type Percent } from 'sushi'
import { type EvmCurrency, TickMath } from 'sushi/evm'

/**
 * The most of each currency minting `position` may pull if the price slips
 * by up to `slippageTolerance`: what Permit2 must be approved and permitted
 * for.
 */
export function getV4MintMaxAmounts(
  position: SushiSwapV4Position,
  slippageTolerance: Percent,
): [Amount<EvmCurrency>, Amount<EvmCurrency>] {
  const { amount0, amount1 } =
    position.mintAmountsWithSlippage(slippageTolerance)
  return [
    new Amount(position.pool.currency0, amount0),
    new Amount(position.pool.currency1, amount1),
  ]
}

export interface V4PopulatedTick {
  tick: number
  liquidityNet: bigint
}

const TICKS_PER_WORD = 256
// Roughly the same coverage as the V3 range editor's 1,250 ticks per side.
const RANGE_CHART_WORDS_PER_SIDE = 5

export type V4TickWordRange = readonly [firstWord: number, lastWord: number]

export function getV4TickWordRange(
  tickSpacing: number,
  currentTick?: number,
): V4TickWordRange {
  const ticksPerWord = tickSpacing * TICKS_PER_WORD
  const firstWord = Math.floor(TickMath.MIN_TICK / ticksPerWord)
  const lastWord = Math.floor(TickMath.MAX_TICK / ticksPerWord)
  if (currentTick === undefined) return [firstWord, lastWord]

  const activeWord = Math.floor(currentTick / ticksPerWord)
  return [
    Math.max(firstWord, activeWord - RANGE_CHART_WORDS_PER_SIDE),
    Math.min(lastWord, activeWord + RANGE_CHART_WORDS_PER_SIDE),
  ]
}

export function getV4TickWordRangeBounds(
  tickSpacing: number,
  [firstWord, lastWord]: V4TickWordRange,
): readonly [lowerTick: number, upperTick: number] {
  const ticksPerWord = tickSpacing * TICKS_PER_WORD
  return [
    Math.max(TickMath.MIN_TICK, firstWord * ticksPerWord),
    Math.min(TickMath.MAX_TICK, (lastWord + 1) * ticksPerWord),
  ]
}

/** Bitmap words for all ticks in the pool or for a range around the active word. */
export function getV4TickBitmapWords(
  tickSpacing: number,
  [firstWord, lastWord] = getV4TickWordRange(tickSpacing),
): number[] {
  const words: number[] = []
  for (let word = firstWord; word <= lastWord; word++) {
    words.push(word)
  }
  return words
}
