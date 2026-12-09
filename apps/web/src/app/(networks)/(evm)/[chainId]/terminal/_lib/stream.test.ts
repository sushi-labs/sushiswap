import {
  getTerminalCandles,
  getTerminalHolders,
  getTerminalTrades,
  type TerminalCandles,
} from '@sushiswap/graph-client/data-api'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { validatedKey } from '../pool/[poolKey]/definition'
import { followTerminalStream } from './stream'

vi.mock('src/lib/constants', () => ({
  SUSHI_DATA_API_HOST: 'https://data.example',
}))
vi.mock('@sushiswap/graph-client/data-api', () => ({
  getTerminalTrades: vi.fn(),
  getTerminalCandles: vi.fn(),
  getTerminalHolders: vi.fn(),
}))
class Source extends EventTarget {
  static instances: Source[] = []
  static CLOSED = 2
  readyState = 0
  onerror?: () => void
  close = vi.fn()
  constructor(readonly url: URL) {
    super()
    Source.instances.push(this)
  }
  emit(event: string, payload: unknown) {
    this.dispatchEvent(
      new MessageEvent(event, { data: JSON.stringify(payload) }),
    )
  }
}

const token = '0x0000000000000000000000000000000000000001'
const pool = validatedKey(4663, `4663:${token}`)
const firstPage = { endCursor: null, hasMore: false, streamCursor: 'old' }
const firstTrades = { ...firstPage, nodes: [], totalCount: 0 }
const firstCandles: TerminalCandles = {
  ...firstPage,
  nodes: [],
  context: { baseToken: token, quoteToken: token },
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('EventSource', Source)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  Source.instances = []
})

describe('terminal stream handoff', () => {
  it('decodes trade updates, then drops old events and resumes only from the replacement snapshot', async () => {
    const next = { ...firstTrades, streamCursor: 'new' }
    vi.mocked(getTerminalTrades).mockResolvedValue(next)
    const update = vi.fn()
    const replace = vi.fn()
    const close = followTerminalStream({
      kind: 'trade',
      input: { pool },
      initial: firstTrades,
      replace,
      update,
      status: vi.fn(),
    })
    const first = Source.instances[0]!
    expect(first.url.pathname).toBe('/stream/terminal/trades')
    expect(Object.fromEntries(first.url.searchParams)).toEqual({
      pool,
      cursor: 'old',
    })
    const batch = { streamCursor: 'live', inserted: [], corrected: [] }
    first.emit('trade.update', batch)
    expect(update).toHaveBeenCalledWith(batch)

    first.dispatchEvent(new Event('trade.reset'))
    first.emit('trade.update', { ...batch, streamCursor: 'stale' })
    await Promise.resolve()
    expect(update).toHaveBeenCalledOnce()
    expect(getTerminalTrades).toHaveBeenCalledWith({ input: { pool } })
    expect(replace).toHaveBeenCalledWith(next)
    expect(Source.instances[1]?.url.searchParams.get('cursor')).toBe('new')
    close()
    expect(Source.instances[1]?.close).toHaveBeenCalledOnce()
  })

  it('matches the candle snapshot and SSE subscription, and refetches an invalid update', async () => {
    const next = { ...firstCandles, streamCursor: 'new' }
    vi.mocked(getTerminalCandles).mockResolvedValue(next)
    const update = vi.fn()
    const replace = vi.fn()
    const close = followTerminalStream({
      kind: 'candle',
      input: {
        pool,
        interval: 'ONE_SECOND',
        denomination: 'TOKEN0',
        first: 400,
      },
      initial: firstCandles,
      replace,
      update,
      status: vi.fn(),
    })
    const first = Source.instances[0]!
    expect(first.url.pathname).toBe('/stream/terminal/candles')
    expect(Object.fromEntries(first.url.searchParams)).toEqual({
      pool,
      interval: '1s',
      denomination: 'TOKEN0',
      cursor: 'old',
    })
    const batch = { streamCursor: 'live', candles: [], deleted: [10] }
    first.emit('candle.update', { ...batch, interval: '1s' })
    expect(update).toHaveBeenCalledWith(batch)

    first.emit('candle.update', { streamCursor: 'bad', candles: [] })
    await Promise.resolve()
    expect(update).toHaveBeenCalledOnce()
    expect(getTerminalCandles).toHaveBeenCalledWith({
      input: {
        pool,
        interval: 'ONE_SECOND',
        denomination: 'TOKEN0',
        first: 400,
      },
    })
    expect(replace).toHaveBeenCalledWith(next)
    close()
  })

  it('does not reopen when chart reset synchronously unsubscribes', async () => {
    vi.mocked(getTerminalCandles).mockResolvedValue({
      ...firstCandles,
      streamCursor: 'new',
    })
    const close = followTerminalStream({
      kind: 'candle',
      input: { pool, interval: 'ONE_MINUTE' },
      initial: firstCandles,
      replace: () => close(),
      update: vi.fn(),
      status: vi.fn(),
    })
    Source.instances[0]!.dispatchEvent(new Event('candle.reset'))
    await Promise.resolve()
    expect(Source.instances).toHaveLength(1)
  })

  it('lets EventSource resume transient failures and refetches after a terminal close', async () => {
    vi.mocked(getTerminalTrades).mockResolvedValue(firstTrades)
    const status = vi.fn()
    const close = followTerminalStream({
      kind: 'trade',
      input: { pool },
      initial: firstTrades,
      replace: vi.fn(),
      update: vi.fn(),
      status,
    })
    const first = Source.instances[0]!
    first.onerror?.()
    expect(status).toHaveBeenLastCalledWith(false)
    expect(first.close).not.toHaveBeenCalled()
    expect(getTerminalTrades).not.toHaveBeenCalled()

    first.readyState = Source.CLOSED
    first.onerror?.()
    await Promise.resolve()
    expect(getTerminalTrades).toHaveBeenCalledOnce()
    expect(Source.instances).toHaveLength(2)
    close()
  })

  it('waits for a holders snapshot and delivers a replacement page', async () => {
    vi.useFakeTimers()
    const page = {
      holderCount: 0,
      supply: '0',
      burned: '0',
      top10Balance: '0',
      holders: { nodes: [], endCursor: null, hasMore: false },
    }
    vi.mocked(getTerminalHolders).mockResolvedValue({
      ...page,
      streamCursor: 'ready',
    })
    const input = { chainId: 4663, token, first: 50 } as const
    const update = vi.fn()
    const close = followTerminalStream({
      kind: 'holders',
      input,
      initial: null,
      update,
      replace: vi.fn(),
      status: vi.fn(),
    })
    expect(Source.instances).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(30_000)
    expect(getTerminalHolders).toHaveBeenCalledWith({ input })
    const first = Source.instances[0]!
    expect(first.url.pathname).toBe('/stream/terminal/holders')
    expect(Object.fromEntries(first.url.searchParams)).toEqual({
      chainId: '4663',
      token,
      first: '50',
      cursor: 'ready',
    })
    const livePage = {
      ...page,
      holderCount: 1,
      supply: '100',
      burned: '30',
      top10Balance: '70',
    }
    first.emit('holders.update', {
      tokenHolders: livePage,
      streamCursor: 'live',
    })
    expect(update).toHaveBeenCalledWith({ ...livePage, streamCursor: 'live' })
    close()
  })
})
