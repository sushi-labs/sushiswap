/** @vitest-environment jsdom */

import type { TerminalTrades } from '@sushiswap/graph-client/data-api'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Activity, act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { followTerminalStream } from '../../../_lib/stream'
import { validatedKey } from '../definition'
import { useLiveTrades } from './use-live-trades'

vi.mock('@sushiswap/graph-client/data-api', () => ({
  getTerminalTrades: vi.fn(),
}))
vi.mock('../../../_lib/stream', () => ({
  followTerminalStream: vi.fn(() => () => {}),
}))

const pool = validatedKey(
  4663,
  '4663:0x0000000000000000000000000000000000000001',
)
const trade = (blockNumber: string, timestamp: number) => ({
  blockNumber,
  logIndex: 0,
  timestamp,
  amount0: '1',
  amount1: '-1',
  price0Usd: null,
  price1Usd: null,
  amountUsd: null,
  transactionHash: `0x${blockNumber.padStart(64, '0')}` as const,
  transactionSender: null,
})
const rendered: TerminalTrades = {
  endCursor: null,
  hasMore: false,
  totalCount: 1,
  streamCursor: 'rendered',
  nodes: [trade('1', 100)],
}

let root: Root
let container: HTMLDivElement
let tape: ReturnType<typeof useLiveTrades> | undefined
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function Tape({ initial }: { initial: TerminalTrades }) {
  tape = useLiveTrades(pool, initial)
  return null
}
function render(mode: 'visible' | 'hidden', initial = rendered) {
  act(() =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <Activity mode={mode}>
          <Tape initial={initial} />
        </Activity>
      </QueryClientProvider>,
    ),
  )
}
function lastStream() {
  return vi.mocked(followTerminalStream<'trade'>).mock.calls.at(-1)![0]
}

beforeEach(() => {
  vi.mocked(followTerminalStream).mockClear()
  container = document.createElement('div')
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  tape = undefined
})

it('resumes the held tape when a hidden route is shown again', () => {
  render('visible')
  act(() =>
    lastStream().update({
      inserted: [trade('2', 101)],
      corrected: [],
      streamCursor: 'newest',
    }),
  )
  render('hidden')
  render('visible')

  expect(lastStream().initial).toEqual(
    expect.objectContaining({ streamCursor: 'newest' }),
  )
  expect(tape?.snapshot.nodes.map((row) => row.blockNumber)).toEqual(['2', '1'])
})

it('restarts from a new server page', () => {
  render('visible')
  act(() =>
    lastStream().update({
      inserted: [trade('2', 101)],
      corrected: [],
      streamCursor: 'newest',
    }),
  )
  const fresh = { ...rendered, streamCursor: 'fresh', nodes: [trade('3', 102)] }
  render('visible', fresh)

  expect(lastStream().initial).toBe(fresh)
  expect(tape?.snapshot.nodes.map((row) => row.blockNumber)).toEqual(['3'])
})
