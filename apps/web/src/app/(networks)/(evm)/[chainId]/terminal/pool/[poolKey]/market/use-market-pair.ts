'use client'

import {
  getTerminalMarket,
  type TerminalDefinition,
  type TerminalMarket,
} from '@sushiswap/graph-client/data-api'
import { useQuery } from '@tanstack/react-query'
import { getBaseQuoteTokens } from '../../../_lib/get-base-quote-tokens'
import { type MarketTokenPair, orientMarketTokens } from './orient-market'
import { terminalMarketQueryKey } from './use-terminal-market'

/** Subscribe to the summary's authoritative quote orientation without a second polling loop. */
export function useMarketPair(
  def: TerminalDefinition,
  initial?: TerminalMarket,
): MarketTokenPair {
  const { data } = useQuery<TerminalMarket>({
    queryKey: terminalMarketQueryKey(def.key),
    queryFn: () => getTerminalMarket({ pool: def.key }),
    enabled: false,
  })

  const market = data ?? initial
  return orientMarketTokens(
    getBaseQuoteTokens(def, market?.pool.quoteToken),
    market,
  )
}
