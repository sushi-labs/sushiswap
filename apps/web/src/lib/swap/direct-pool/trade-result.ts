import type { UseEvmTradeReturn } from 'src/lib/hooks/react-query/trade/types'
import { formatEvmSwapFee, getEvmSwapFeeAmount } from 'src/lib/swap/fee'
import { Amount, Price, subtractSlippage } from 'sushi'
import {
  type EvmAddress,
  type EvmCurrency,
  RED_SNWAPPER_ADDRESS,
} from 'sushi/evm'
import type { PublicClient } from 'viem'
import { encodeDirectPoolSwap } from './encode-swap'
import type { DirectPoolQuote, DirectPoolRoute } from './types'

export type DirectPoolTrade = Omit<
  UseEvmTradeReturn,
  'gasSpent' | 'gasSpentUsd'
> & {
  amountIn: Amount<EvmCurrency>
  amountOut: Amount<EvmCurrency>
  minAmountOut: Amount<EvmCurrency>
  estimatedGas: bigint
}

export async function createDirectPoolTrade({
  route,
  amountIn,
  toToken,
  quote,
  fee,
  slippagePercentage,
  wallet,
}: {
  route: DirectPoolRoute
  amountIn: Amount<EvmCurrency>
  toToken: EvmCurrency
  quote: DirectPoolQuote
  fee: number
  slippagePercentage: string
  wallet?: {
    address: EvmAddress
    recipient: EvmAddress
    client: Pick<PublicClient, 'estimateGas'>
  }
}): Promise<DirectPoolTrade> {
  if (quote.amountOut <= 0n) throw new Error('Empty direct pool quote')
  const amountOut = new Amount(toToken, quote.amountOut)
  // Subtract the exact integer transfer encoded for the fee collector.
  const feeAmount = getEvmSwapFeeAmount(amountOut, fee)
  const minAmountOut = subtractSlippage(
    amountOut.sub(feeAmount),
    Number(slippagePercentage) / 100,
  )

  let estimatedGas = quote.gasEstimate
  let tx: UseEvmTradeReturn['tx']
  if (wallet) {
    const { address, recipient, client } = wallet
    const request = {
      to: RED_SNWAPPER_ADDRESS[route.chainId],
      ...encodeDirectPoolSwap({
        route,
        recipient,
        feeAmount: feeAmount.amount,
        amountIn: amountIn.amount,
        amountOut: quote.amountOut,
        amountOutMin: minAmountOut.amount,
      }),
    }
    estimatedGas = await client.estimateGas({ account: address, ...request })
    tx = { from: address, ...request, gas: estimatedGas.toString() }
  }

  return {
    swapPrice: new Price({ baseAmount: amountIn, quoteAmount: amountOut }),
    priceImpact: undefined,
    amountIn,
    amountOut,
    minAmountOut,
    estimatedGas,
    route: undefined,
    status: 'Success',
    tx,
    tokenTax: undefined,
    fee: formatEvmSwapFee(feeAmount),
    routingSource: 'Direct pool',
  }
}
