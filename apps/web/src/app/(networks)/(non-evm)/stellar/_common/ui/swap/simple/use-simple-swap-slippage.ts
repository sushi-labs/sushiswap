import { SlippageToleranceStorageKey } from '@sushiswap/hooks'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import { parseSlippageTolerance } from '~stellar/_common/lib/utils/error-helpers'

export function useSimpleSwapSlippage(outputAmount: bigint): {
  slippagePercent: number
  amountOutMinimum: bigint
} {
  const [, { slippageTolerance }] = useSlippageTolerance(
    SlippageToleranceStorageKey.Swap,
  )
  const slippagePercent = parseSlippageTolerance(slippageTolerance)
  const slippageBps = Math.floor(slippagePercent * 100)
  const minimum = (outputAmount * BigInt(10_000 - slippageBps)) / 10_000n

  // A positive quote must retain at least one unit of slippage protection.
  return {
    slippagePercent,
    amountOutMinimum: outputAmount > 0n && minimum === 0n ? 1n : minimum,
  }
}
