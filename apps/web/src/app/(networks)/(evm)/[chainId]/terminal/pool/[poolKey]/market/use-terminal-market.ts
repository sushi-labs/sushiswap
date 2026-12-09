'use client'
import {
  getTerminalMarket,
  type TerminalMarket,
  type TerminalPoolKey,
} from '@sushiswap/graph-client/data-api'
import { useQuery } from '@tanstack/react-query'

export function terminalMarketQueryKey(pool: TerminalPoolKey) {
  return ['terminal', 'market', pool] as const
}

/** Polled market snapshot; every consumer shares one cache entry. */
export function useTerminalMarket(
  pool: TerminalPoolKey,
  initial: TerminalMarket,
) {
  return useQuery({
    queryKey: terminalMarketQueryKey(pool),
    queryFn: () => getTerminalMarket({ pool }),
    initialData: initial,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })
}
