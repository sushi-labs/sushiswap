import type { UseEvmTradeReturn } from 'src/lib/hooks/react-query'
import { EVM_TRADE_GAS_MARGIN_PERCENT } from 'src/lib/hooks/react-query/trade/evm-trade-gas-margin'
import { getFeeString } from 'src/lib/swap/fee'
import { Amount, type Fraction, Price, subtractSlippage, ZERO } from 'sushi'
import {
  addGasMargin,
  type EvmChainId,
  type EvmCurrency,
  EvmNative,
} from 'sushi/evm'
import type { CreateDirectPoolTradeParams } from './types'

export function getFeeBips(fee: number): bigint {
  return BigInt(Math.round(fee * 10_000))
}

export function applyOutputFee(amount: bigint, fee: number): bigint {
  return (amount * (10_000n - getFeeBips(fee))) / 10_000n
}

export function getDirectPoolGasCost({
  chainId,
  estimatedGas,
  gasPrice,
  nativePrice,
}: {
  chainId: EvmChainId
  estimatedGas: bigint
  gasPrice: bigint | null | undefined
  nativePrice: Fraction | undefined
}): Pick<UseEvmTradeReturn, 'gasSpent' | 'gasSpentUsd'> {
  if (!gasPrice) {
    return { gasSpent: undefined, gasSpentUsd: undefined }
  }

  const gasSpent = new Amount(
    EvmNative.fromChainId(chainId),
    gasPrice * addGasMargin(estimatedGas, EVM_TRADE_GAS_MARGIN_PERCENT),
  )

  return {
    gasSpent: gasSpent.toSignificant(4),
    gasSpentUsd: nativePrice
      ? gasSpent.mul(nativePrice.asFraction).toSignificant(4)
      : undefined,
  }
}

export function getBetterTrade(
  aggregator: UseEvmTradeReturn | undefined,
  direct: UseEvmTradeReturn | undefined,
): UseEvmTradeReturn | undefined {
  const aggregatorValid =
    aggregator?.status === 'Success' && aggregator.amountOut?.gt(ZERO)
  const directValid = direct?.status === 'Success' && direct.amountOut?.gt(ZERO)

  if (!aggregatorValid) return directValid ? direct : (aggregator ?? direct)
  if (!directValid) return aggregator

  return direct.amountOut?.gt(aggregator.amountOut as Amount<EvmCurrency>)
    ? direct
    : aggregator
}

export function getDirectPoolAmounts({
  effectiveFee,
  grossAmountOut,
  slippagePercentage,
  toToken,
}: Pick<
  CreateDirectPoolTradeParams,
  'effectiveFee' | 'grossAmountOut' | 'slippagePercentage' | 'toToken'
>): {
  amountOut: Amount<EvmCurrency>
  minAmountOut: Amount<EvmCurrency>
} {
  return {
    amountOut: new Amount(toToken, grossAmountOut),
    minAmountOut: subtractSlippage(
      new Amount(toToken, applyOutputFee(grossAmountOut, effectiveFee)),
      Number(slippagePercentage) / 100,
    ),
  }
}

export function createDirectPoolTrade({
  amount,
  chainId,
  effectiveFee,
  estimatedGas,
  fromToken,
  gasPrice,
  grossAmountOut,
  nativePrice,
  slippagePercentage,
  toToken,
  tx,
}: CreateDirectPoolTradeParams): UseEvmTradeReturn {
  const { amountOut, minAmountOut } = getDirectPoolAmounts({
    effectiveFee,
    grossAmountOut,
    slippagePercentage,
    toToken,
  })
  const gasCost = getDirectPoolGasCost({
    chainId,
    estimatedGas,
    gasPrice,
    nativePrice,
  })

  return {
    swapPrice: amountOut.gt(ZERO)
      ? new Price({ baseAmount: amount, quoteAmount: amountOut })
      : undefined,
    priceImpact: undefined,
    amountIn: amount,
    amountOut,
    minAmountOut,
    gasSpent: gasCost.gasSpent,
    gasSpentUsd: gasCost.gasSpentUsd,
    route: undefined,
    status: 'Success',
    tx,
    tokenTax: undefined,
    fee: getFeeString({
      fromToken,
      toToken,
      tokenOutPrice: undefined,
      minAmountOut,
      fee: effectiveFee,
    }),
    routingSource: 'Direct pool',
  }
}
