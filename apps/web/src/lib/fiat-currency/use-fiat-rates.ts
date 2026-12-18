import { type UseQueryResult, useQuery } from '@tanstack/react-query'
import ms from 'ms'
import { type FiatRate, isFreshRate, parseFiatRates } from './fiat-rates'

export function useFiatRates(enabled: boolean): {
  rates: FiatRate[]
  isLoading: boolean
  isFetching: boolean
  refetch: UseQueryResult<FiatRate[]>['refetch']
} {
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['fiat-rates', 'USD'],
    enabled,
    queryFn: async ({ signal }) => {
      const response = await fetch('/api/fiat-rates', { signal })
      if (!response.ok) throw new Error('Could not load exchange rates')
      return parseFiatRates(await response.json())
    },
    staleTime: ms('1h'),
    refetchInterval: ms('1h'),
    retry: 1,
  })

  // Rates only arrive on the client. Keep the clock out of prerendering.
  if (!data) return { rates: [], isLoading, isFetching, refetch }

  // A failed refresh leaves the last successful response in the query cache.
  const now = Date.now()
  const rates = data.filter((rate) => isFreshRate(rate, now))
  return { rates, isLoading, isFetching, refetch }
}
