import type { TerminalDiscoverPools } from '@sushiswap/graph-client/data-api'
import { getBaseQuoteTokens } from '../_lib/get-base-quote-tokens'

type RankedPool = TerminalDiscoverPools['nodes'][number]
export type DiscoverRow = RankedPool & {
  base: RankedPool['pool']['token0']
  quote: RankedPool['pool']['token1']
  basePriceUsd: RankedPool['price0Usd']
}

export function toDiscoverRow(row: RankedPool): DiscoverRow {
  const { base, quote, orientPair } = getBaseQuoteTokens(row.pool)
  return {
    ...row,
    base,
    quote,
    basePriceUsd: orientPair(row.price0Usd, row.price1Usd).base,
  }
}
