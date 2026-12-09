'use client'

import type {
  TerminalChainId,
  TerminalDefinition,
  TerminalMarket,
  TerminalTrades,
} from '@sushiswap/graph-client/data-api'
import {
  type Context,
  createContext,
  type ReactNode,
  useContext,
  useMemo,
} from 'react'
import { getBaseQuoteTokens } from '../../_lib/get-base-quote-tokens'
import { useHolders } from './holders/use-holders'
import { orientMarketTokens, orientMarketWindow } from './market/orient-market'
import { useTerminalMarket } from './market/use-terminal-market'
import {
  type LiveTrade,
  type OrientedTrade,
  orientTrade,
} from './trades/trade-batch'
import { useLiveTrades } from './trades/use-live-trades'

type PoolDetails = Omit<ReturnType<typeof getBaseQuoteTokens>, 'orientPair'> & {
  chainId: TerminalChainId
  definition: TerminalDefinition
}
type MarketSnapshot = {
  tokens: ReturnType<typeof orientMarketTokens>
  windows: ReturnType<typeof orientMarketWindow>[]
  tvlUsd: TerminalMarket['tvlUsd']
  isError: boolean
}
type PoolTrades = ReturnType<typeof useLiveTrades> & {
  rows: OrientedTrade[]
}
type PoolPrices = { basePriceUsd: number | null; quotePriceUsd: number | null }

const DetailsContext = createContext<PoolDetails | null>(null)
const MarketContext = createContext<MarketSnapshot | null>(null)
const PricesContext = createContext<PoolPrices | null>(null)
const TradesContext = createContext<PoolTrades | null>(null)
const HoldersContext = createContext<ReturnType<typeof useHolders> | null>(null)

export function PoolDataProvider({
  chainId,
  definition,
  initialMarket,
  initialTrades,
  children,
}: {
  chainId: TerminalChainId
  definition: TerminalDefinition
  initialMarket: TerminalMarket
  initialTrades: TerminalTrades
  children: ReactNode
}): ReactNode {
  const { data, isError } = useTerminalMarket(definition.key, initialMarket)
  const { quoteToken } = data.pool
  const pair = useMemo(
    () => getBaseQuoteTokens(definition, quoteToken),
    [definition, quoteToken],
  )

  const { base, quote, orientPair } = pair
  const details = useMemo(
    () => ({ chainId, definition, base, quote }),
    [chainId, definition, base, quote],
  )

  const market = useMemo(
    () => ({
      tokens: orientMarketTokens(pair, data),
      windows: data.windows.map((window) =>
        orientMarketWindow(window, orientPair),
      ),
      tvlUsd: data.tvlUsd,
      isError,
    }),
    [data, isError, pair, orientPair],
  )

  const trades = useLiveTrades(definition.key, initialTrades)
  const rows = useMemo(
    () => trades.snapshot.nodes.map((trade) => orientTrade(trade, orientPair)),
    [trades.snapshot.nodes, orientPair],
  )
  const orientedTrades = useMemo(() => ({ ...trades, rows }), [trades, rows])

  const holders = useHolders({ chainId, token: base.address })

  const { token0, token1 } = trades.latestPriced
  const price0 = displayedPrice(data, token0, 'price0Usd')
  const price1 = displayedPrice(data, token1, 'price1Usd')
  const prices = useMemo(() => {
    const { base, quote } = orientPair(price0, price1)
    return { basePriceUsd: base, quotePriceUsd: quote }
  }, [orientPair, price0, price1])

  return (
    <DetailsContext.Provider value={details}>
      <MarketContext.Provider value={market}>
        <PricesContext.Provider value={prices}>
          <TradesContext.Provider value={orientedTrades}>
            <HoldersContext.Provider value={holders}>
              {children}
            </HoldersContext.Provider>
          </TradesContext.Provider>
        </PricesContext.Provider>
      </MarketContext.Provider>
    </DetailsContext.Provider>
  )
}

function displayedPrice(
  market: TerminalMarket,
  trade: LiveTrade | undefined,
  field: 'price0Usd' | 'price1Usd',
): number | null {
  // A trade delivered by the tape can have a block timestamp older than the
  // market read. Keep displaying that execution price even as stats refresh.
  if (
    trade &&
    (trade.receivedAt !== undefined || trade.timestamp >= market.asOf)
  )
    return trade[field] ?? market[field]
  return market[field]
}

function usePoolData<T>(context: Context<T | null>): T {
  const data = useContext(context)
  if (data === null) throw new Error('Missing PoolDataProvider')
  return data
}

export function usePoolDetails(): PoolDetails {
  return usePoolData(DetailsContext)
}

export function usePoolMarket(): MarketSnapshot {
  return usePoolData(MarketContext)
}

export function usePoolPrices(): PoolPrices {
  return usePoolData(PricesContext)
}

export function usePoolTrades(): PoolTrades {
  return usePoolData(TradesContext)
}

export function usePoolHolders(): ReturnType<typeof useHolders> {
  return usePoolData(HoldersContext)
}
