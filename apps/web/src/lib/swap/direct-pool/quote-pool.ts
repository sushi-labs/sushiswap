import type { PublicClient } from 'viem'
import {
  getSingletonQuoteParameters,
  isSingletonRoute,
} from './protocols/singleton'
import { getDirectPoolQuoteContractParameters } from './protocols/v3'
import type { DirectPoolRoute } from './types'

export async function quoteDirectPool(
  client: Pick<PublicClient, 'readContract'>,
  route: DirectPoolRoute,
  amount: bigint,
): Promise<{ amountOut: bigint; gasEstimate: bigint }> {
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
    getDirectPoolQuoteContractParameters({ ...route, amount }),
  )
  return { amountOut, gasEstimate }
}
