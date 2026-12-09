import {
  getTerminalCandles,
  type TerminalCandles,
} from '@sushiswap/graph-client/data-api'
import type {
  DatafeedConfiguration,
  LibrarySymbolInfo,
  ResolutionString,
} from 'public/trading-view/charting_library/charting_library'
import { expect, it, vi } from 'vitest'
import { followTerminalStream } from '../../../_lib/stream'
import { validatedKey } from '../definition'
import { terminalDatafeed } from './datafeed'

vi.mock('@sushiswap/graph-client/data-api', () => ({
  getTerminalCandles: vi.fn(),
}))
vi.mock('../../../_lib/stream', () => ({
  followTerminalStream: vi.fn(() => () => {}),
}))

it('advertises one-second candles and uses the matching history and live intervals', async () => {
  const token = '0x0000000000000000000000000000000000000001'
  const pool = validatedKey(4663, `4663:${token}`)
  const snapshot: TerminalCandles = {
    endCursor: null,
    hasMore: false,
    streamCursor: 'snapshot',
    context: { baseToken: token, quoteToken: token },
    nodes: [],
  }
  const noop = () => {}
  const { feed, close } = terminalDatafeed(
    pool,
    'TEST',
    '5' as ResolutionString,
    snapshot,
    new Map(),
    noop,
    noop,
    noop,
  )
  const resolution = '1S' as ResolutionString
  const config = await new Promise<DatafeedConfiguration>(feed.onReady)
  const symbol = await new Promise<LibrarySymbolInfo>((resolve) =>
    feed.resolveSymbol(pool, resolve, noop),
  )
  expect(config.supported_resolutions).toContain(resolution)
  expect(symbol.supported_resolutions).toContain(resolution)
  expect(symbol.has_seconds).toBe(true)
  expect(symbol.seconds_multipliers).toEqual(['1'])

  vi.mocked(getTerminalCandles).mockResolvedValue(snapshot)
  const onHistory = vi.fn()
  await feed.getBars(
    symbol,
    resolution,
    { from: 0, to: 100, countBack: 10, firstDataRequest: true },
    onHistory,
    noop,
  )
  expect(getTerminalCandles).toHaveBeenCalledWith({
    input: { pool, interval: 'ONE_SECOND', first: 10 },
  })
  expect(onHistory).toHaveBeenCalledWith([], { noData: true })

  feed.subscribeBars(symbol, resolution, noop, 'one-second', noop)
  expect(followTerminalStream).toHaveBeenCalledWith(
    expect.objectContaining({
      kind: 'candle',
      input: { pool, interval: 'ONE_SECOND', first: 400 },
      initial: snapshot,
    }),
  )
  close()
})

it('resumes a rebuilt feed from the newest snapshot until its resolution is unsubscribed', async () => {
  const token = '0x0000000000000000000000000000000000000001'
  const pool = validatedKey(4663, `4663:${token}`)
  const page = (streamCursor: string): TerminalCandles => ({
    endCursor: null,
    hasMore: false,
    streamCursor,
    context: { baseToken: token, quoteToken: token },
    nodes: [],
  })
  const noop = () => {}
  const resolution = '5' as ResolutionString
  const snapshots = new Map<string, TerminalCandles>()
  const first = terminalDatafeed(
    pool,
    'TEST',
    resolution,
    page('rendered'),
    snapshots,
    noop,
    noop,
    noop,
  )
  const symbol = await new Promise<LibrarySymbolInfo>((resolve) =>
    first.feed.resolveSymbol(pool, resolve, noop),
  )
  vi.mocked(followTerminalStream).mockClear()
  first.feed.subscribeBars(symbol, resolution, noop, 'live', noop)
  const { update } = vi.mocked(followTerminalStream<'candle'>).mock.calls[0]![0]
  update({ deleted: [], candles: [], streamCursor: 'newest' })
  first.close()

  const second = terminalDatafeed(
    pool,
    'TEST',
    resolution,
    page('rendered'),
    snapshots,
    noop,
    noop,
    noop,
  )
  second.feed.subscribeBars(symbol, resolution, noop, 'live', noop)
  expect(vi.mocked(followTerminalStream).mock.calls[1]![0].initial).toEqual(
    expect.objectContaining({ streamCursor: 'newest' }),
  )

  second.feed.unsubscribeBars('live')
  expect(snapshots.has(resolution)).toBe(false)
  second.close()
})
