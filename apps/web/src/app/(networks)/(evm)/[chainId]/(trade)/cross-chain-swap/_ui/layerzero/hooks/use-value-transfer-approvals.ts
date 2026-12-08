import {
  type UseQueryResult,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { fetchValueTransferMetadata } from 'src/lib/swap/value-transfer/api'
import {
  getValueTransferApproval,
  validateValueTransferUserSteps,
} from 'src/lib/swap/value-transfer/execution'
import type {
  ValueTransferMetadataResponse,
  ValueTransferUserStep,
} from 'src/lib/swap/value-transfer/schemas'
import type { ValueTransferTrade } from 'src/lib/swap/value-transfer/trade'
import { Amount } from 'sushi'
import { type EvmAddress, EvmToken } from 'sushi/evm'
import { valueTransferUserStepsQueryOptions } from './value-transfer-user-steps-query'

export interface ValueTransferApproval {
  amount: Amount<EvmToken>
  contract: EvmAddress
}

export function getValueTransferApprovals(
  quote: ValueTransferTrade,
  steps: readonly ValueTransferUserStep[],
  metadata: ValueTransferMetadataResponse,
): ValueTransferApproval[] {
  if (quote.srcChain.chainType !== 'EVM' || !(quote.token0 instanceof EvmToken))
    return []
  if (
    quote.token0.chainId !== quote.fromChainId ||
    quote.token0.address.toLowerCase() !==
      quote.quoteRequest.srcTokenAddress.toLowerCase()
  )
    throw new Error('The approval token does not match the selected token')
  validateValueTransferUserSteps(quote, steps, metadata)
  const approvals = new Map<string, ValueTransferApproval>()
  for (const step of steps) {
    const approval = getValueTransferApproval(step)
    if (!approval) continue
    const { spender } = approval
    // Reuse Sushi's allowance checks once per spender for the full input amount.
    approvals.set(spender.toLowerCase(), {
      amount: new Amount(quote.token0, quote.amountIn),
      contract: spender,
    })
  }
  return [...approvals.values()]
}

export function useValueTransferApprovals({
  quote,
  enabled,
}: {
  quote: ValueTransferTrade | null | undefined
  enabled: boolean
}): UseQueryResult<ValueTransferApproval[], Error> {
  const queryClient = useQueryClient()
  const quoteInputs = [
    quote?.sourceAddress,
    quote?.recipient,
    quote?.fromChainId,
    quote?.toChainId,
    quote?.token0.id,
    quote?.token1.id,
    quote?.amountIn.toString(),
    quote?.quoteRequest.options?.feeTolerance?.amount,
  ]
  return useQuery({
    queryKey: ['value-transfer-approvals', quote?.quote.id, ...quoteInputs],
    placeholderData: (previous, previousQuery) => {
      // Keep pending wallet approvals mounted while the same inputs re-quote.
      if (
        quoteInputs.every(
          (input, index) => input === previousQuery?.queryKey[index + 2],
        )
      )
        return previous
    },
    queryFn: async () => {
      if (!quote) throw new Error('No LayerZero quote')
      const steps = await queryClient.fetchQuery(
        valueTransferUserStepsQueryOptions(quote.quote.id),
      )
      const metadata = await queryClient.fetchQuery({
        queryKey: ['value-transfer-metadata'],
        queryFn: ({ signal }) => fetchValueTransferMetadata(signal),
        staleTime: 60_000,
      })
      return getValueTransferApprovals(quote, steps, metadata)
    },
    enabled:
      enabled &&
      Boolean(
        quote?.sourceAddress &&
          quote.recipient &&
          quote.srcChain.chainType === 'EVM' &&
          quote.token0 instanceof EvmToken,
      ),
    staleTime: 20_000,
    retry: false,
  })
}
