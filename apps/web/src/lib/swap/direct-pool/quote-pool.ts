import type { PublicClient } from 'viem'
import {
  getSingletonQuoteParameters,
  isSingletonRoute,
} from './protocols/singleton'
import { getV3QuoteParameters } from './protocols/v3'
import type { DirectPoolQuote, DirectPoolRoute } from './types'

export async function quoteDirectPool(
  client: Pick<PublicClient, 'readContract'>,
  route: DirectPoolRoute,
  amount: bigint,
): Promise<DirectPoolQuote> {
  if (isSingletonRoute(route)) {
    const parameters = getSingletonQuoteParameters(route, amount)
    const [amountOut, gasEstimate] = await client.readContract<
      typeof parameters.abi,
      typeof parameters.functionName,
      typeof parameters.args
    >(parameters)
    return { amountOut, gasEstimate }
  }

  const [amountOut, , , gasEstimate] = await client.readContract(
    getV3QuoteParameters(route, amount),
  )
  return { amountOut, gasEstimate }
}
