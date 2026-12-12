import { Amount, type Fraction } from 'sushi'
import { addGasMargin, type EvmChainId, EvmNative } from 'sushi/evm'
import type { UseEvmTradeReturn } from './types'

export const EVM_TRADE_GAS_MARGIN_PERCENT = 80

export function getEvmTradeGasCost({
  chainId,
  estimatedGas,
  gasPrice,
  nativePrice,
}: {
  chainId: EvmChainId
  estimatedGas: bigint | number
  gasPrice: bigint | null | undefined
  nativePrice: Fraction | undefined
}): Pick<UseEvmTradeReturn, 'gasSpent' | 'gasSpentUsd'> {
  if (!gasPrice) return { gasSpent: undefined, gasSpentUsd: undefined }

  const gas =
    typeof estimatedGas === 'number'
      ? BigInt(Math.floor(estimatedGas))
      : estimatedGas
  const gasSpent = new Amount(
    EvmNative.fromChainId(chainId),
    gasPrice * addGasMargin(gas, EVM_TRADE_GAS_MARGIN_PERCENT),
  )
  return {
    gasSpent: gasSpent.toSignificant(4),
    gasSpentUsd: nativePrice
      ? gasSpent.mul(nativePrice.asFraction).toSignificant(4)
      : undefined,
  }
}
