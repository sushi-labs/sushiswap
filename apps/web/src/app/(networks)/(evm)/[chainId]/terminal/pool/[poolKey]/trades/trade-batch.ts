import type { TerminalTrades } from '@sushiswap/graph-client/data-api'
import type { OrientPair } from '../../../_lib/get-base-quote-tokens'
import type { TradeUpdate } from '../../../_lib/stream-sources'

type Row = TerminalTrades['nodes'][number]
export type LiveTrade = Row & { receivedAt?: number }
export type LiveTradeSnapshot = Omit<TerminalTrades, 'nodes'> & {
  nodes: LiveTrade[]
}

export type OrientedTrade = LiveTrade & {
  baseAmount: bigint
  basePriceUsd: number | null
  isBuy: boolean
}

export function orientTrade(
  trade: LiveTrade,
  orientPair: OrientPair,
): OrientedTrade {
  const { base } = orientPair(
    { amount: trade.amount0, priceUsd: trade.price0Usd },
    { amount: trade.amount1, priceUsd: trade.price1Usd },
  )
  const baseAmount = BigInt(base.amount)
  // The pool pays out the base token on a buy.
  return {
    ...trade,
    baseAmount,
    basePriceUsd: base.priceUsd,
    isBuy: baseAmount < 0n,
  }
}

export function identity(t: Row) {
  return `${t.blockNumber}:${t.logIndex}`
}
export function newestFirst(a: Row, b: Row): number {
  return (
    b.timestamp - a.timestamp ||
    Number(BigInt(b.blockNumber) - BigInt(a.blockNumber)) ||
    b.logIndex - a.logIndex
  )
}

/** Reconnects can deliver new trades in the replacement page instead of a delta. */
export function replaceTradeSnapshot(
  prev: LiveTradeSnapshot,
  page: TerminalTrades,
  receivedAt: number,
): LiveTradeSnapshot {
  const previous = new Map(prev.nodes.map((row) => [identity(row), row]))
  const oldest = prev.nodes.at(-1)
  return {
    ...page,
    nodes: page.nodes.map((row) => {
      const existing = previous.get(identity(row))
      if (existing) return { ...existing, ...row }
      // Ignore older history, but include new rows interleaved with known ones.
      if (oldest && newestFirst(row, oldest) > 0) return row
      return { ...row, receivedAt }
    }),
  }
}

export function applyTradeBatch(
  prev: LiveTradeSnapshot,
  delta: TradeUpdate,
  receivedAt: number,
): LiveTradeSnapshot {
  if (prev.streamCursor === delta.streamCursor) return prev
  const rows = new Map(prev.nodes.map((row) => [identity(row), row]))
  for (const row of delta.corrected) {
    const id = identity(row)
    const previous = rows.get(id)
    if (previous) rows.set(id, { ...previous, ...row })
  }
  for (const row of delta.inserted) {
    const id = identity(row)
    const previous = rows.get(id)
    rows.set(id, previous ? { ...previous, ...row } : { ...row, receivedAt })
  }
  const nodes = [...rows.values()].sort(newestFirst)
  return {
    ...prev,
    nodes,
    totalCount: prev.totalCount + delta.inserted.length,
    streamCursor: delta.streamCursor,
  }
}
