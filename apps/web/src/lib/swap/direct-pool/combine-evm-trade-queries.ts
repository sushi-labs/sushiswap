import type { UseQueryResult } from '@tanstack/react-query'
import type { UseEvmTradeReturn } from 'src/lib/hooks/react-query/trade/types'
import { ZERO } from 'sushi'

export type CombinedEvmTradeQueryResult = Pick<
  UseQueryResult<UseEvmTradeReturn, Error>,
  | 'data'
  | 'error'
  | 'isError'
  | 'isFetched'
  | 'isFetching'
  | 'isInitialLoading'
  | 'isLoading'
  | 'isSuccess'
>

export function getBetterTrade(
  aggregator: UseEvmTradeReturn | undefined,
  direct: UseEvmTradeReturn | undefined,
): UseEvmTradeReturn | undefined {
  if (direct?.status !== 'Success' || !direct.amountOut?.gt(ZERO)) {
    return aggregator
  }
  if (aggregator?.status !== 'Success' || !aggregator.amountOut) return direct
  return direct.amountOut.gt(aggregator.amountOut) ? direct : aggregator
}

export function combineEvmTradeQueries(
  aggregator: CombinedEvmTradeQueryResult,
  direct: CombinedEvmTradeQueryResult | undefined,
  mode: 'quote' | 'swap' = 'quote',
): CombinedEvmTradeQueryResult {
  if (!direct) {
    return {
      data: aggregator.data,
      error: aggregator.error,
      isError: aggregator.isError,
      isFetched: aggregator.isFetched,
      isFetching: aggregator.isFetching,
      isInitialLoading: aggregator.isInitialLoading,
      isLoading: aggregator.isLoading,
      isSuccess: aggregator.isSuccess,
    }
  }

  const isFetching = aggregator.isFetching || direct.isFetching
  const pending = aggregator.isLoading || direct.isLoading
  // Quick Buy waits for each first attempt. Polling a failed route also sets
  // isLoading, but must leave the other route available for confirmation.
  const waitingForSimulation =
    mode === 'swap' &&
    ((aggregator.isLoading && !aggregator.isFetched) ||
      (direct.isLoading && !direct.isFetched))

  function candidate(
    query: CombinedEvmTradeQueryResult,
  ): UseEvmTradeReturn | undefined {
    // A failed refresh can still have cached transaction data.
    if (
      query.isError ||
      waitingForSimulation ||
      (mode === 'swap' && !query.data?.tx)
    )
      return
    return query.data
  }

  const data = getBetterTrade(candidate(aggregator), candidate(direct))
  const isLoading = !data && pending
  let error: Error | null = null
  if (!data && !isFetching) {
    error = aggregator.error ?? direct.error
    if (!error && mode === 'swap' && (aggregator.data || direct.data)) {
      error = new Error('No executable swap route')
    }
  }

  return {
    data,
    error,
    isError: Boolean(error),
    isFetched: Boolean(data || error),
    isFetching,
    isInitialLoading: isLoading,
    isLoading,
    isSuccess: Boolean(data),
  }
}
