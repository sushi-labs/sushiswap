import type { TerminalMarket } from '@sushiswap/graph-client/data-api'
import type {
  getBaseQuoteTokens,
  OrientPair,
} from '../../../_lib/get-base-quote-tokens'

type TokenPair = ReturnType<typeof getBaseQuoteTokens>
type MarketToken = {
  token: TokenPair['base']
  priceUsd: number | null
  marketCapUsd: number | null
}

export type MarketTokenPair = { base: MarketToken; quote: MarketToken }

export function orientMarketTokens(
  { base, quote, orientPair }: TokenPair,
  market: TerminalMarket | undefined,
): MarketTokenPair {
  const fields = orientPair(
    {
      priceUsd: market?.price0Usd ?? null,
      marketCapUsd: market?.marketCap0Usd ?? null,
    },
    {
      priceUsd: market?.price1Usd ?? null,
      marketCapUsd: market?.marketCap1Usd ?? null,
    },
  )
  return {
    base: { token: base, ...fields.base },
    quote: { token: quote, ...fields.quote },
  }
}

type MarketWindow = TerminalMarket['windows'][number]
type MarketActivity = {
  buys: number
  sells: number
  buyVolumeUsd: number
  sellVolumeUsd: number
  netVolumeUsd: number
}

export function orientMarketWindow(
  window: MarketWindow,
  orientPair: OrientPair,
): MarketWindow & { activity: MarketActivity } {
  const { base, quote } = orientPair(
    { count: window.buyCount0, volumeUsd: window.buyVolume0Usd },
    {
      count: window.tradeCount - window.buyCount0,
      volumeUsd: window.volumeUsd - window.buyVolume0Usd,
    },
  )
  return {
    ...window,
    activity: {
      buys: base.count,
      sells: quote.count,
      buyVolumeUsd: base.volumeUsd,
      sellVolumeUsd: quote.volumeUsd,
      netVolumeUsd: base.volumeUsd - quote.volumeUsd,
    },
  }
}
