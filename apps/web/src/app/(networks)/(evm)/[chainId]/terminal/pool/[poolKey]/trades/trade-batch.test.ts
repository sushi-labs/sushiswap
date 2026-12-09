import type { TerminalTrades } from '@sushiswap/graph-client/data-api'
import { expect, it } from 'vitest'
import { applyTradeBatch, replaceTradeSnapshot } from './trade-batch'

const trade = {
  blockNumber: '9007199254740993',
  logIndex: 1,
  timestamp: 1,
  amount0: '-1',
  amount1: '2',
  price0Usd: null,
  price1Usd: null,
  amountUsd: null,
  transactionSender: null,
  transactionHash: `0x${'0'.repeat(64)}` as const,
}
const first: TerminalTrades = {
  streamCursor: 'first',
  nodes: [trade],
  totalCount: 32,
  endCursor: 'history',
  hasMore: true,
}
it('merges corrected and inserted trades and keeps the original history boundary', () => {
  const inserted = { ...trade, blockNumber: '9007199254740994' }
  const update = {
    corrected: [{ ...trade, amountUsd: 5 }],
    inserted: [inserted],
    streamCursor: 'later',
  }
  const next = applyTradeBatch(first, update, 1000)
  expect(next.nodes).toEqual([
    { ...inserted, receivedAt: 1000 },
    update.corrected[0],
  ])
  expect(next).toMatchObject({ totalCount: 33, endCursor: 'history' })
  expect(applyTradeBatch(next, update, 2000)).toBe(next)
})
it('does not renew the highlight for an existing trade', () => {
  const inserted = { ...trade, blockNumber: '9007199254740994' }
  const next = applyTradeBatch(
    first,
    { inserted: [inserted], corrected: [], streamCursor: 'later' },
    1000,
  )
  const corrected = { ...inserted, amountUsd: 5 }
  expect(
    applyTradeBatch(
      next,
      { inserted: [trade], corrected: [corrected], streamCursor: 'latest' },
      2000,
    ).nodes,
  ).toEqual([{ ...corrected, receivedAt: 1000 }, trade])
})
it('advances empty batches without changing the displayed trades', () => {
  expect(
    applyTradeBatch(
      first,
      { inserted: [], corrected: [], streamCursor: 'quiet' },
      1000,
    ),
  ).toEqual({ ...first, streamCursor: 'quiet' })
})

it('highlights new trades interleaved with known rows after a reconnect', () => {
  const newest = { ...trade, logIndex: 5, receivedAt: 1000 }
  const top = { ...trade, logIndex: 6 }
  const interleaved = { ...trade, logIndex: 3 }
  const older = { ...trade, logIndex: 0 }

  const refreshed = replaceTradeSnapshot(
    { ...first, nodes: [newest, trade] },
    {
      ...first,
      nodes: [top, { ...trade, logIndex: 5 }, interleaved, trade, older],
    },
    2000,
  )

  expect(refreshed.nodes).toEqual([
    { ...top, receivedAt: 2000 },
    newest,
    { ...interleaved, receivedAt: 2000 },
    trade,
    older,
  ])
})
