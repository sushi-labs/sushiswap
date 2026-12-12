/** @vitest-environment jsdom */

import {
  getTerminalHolders,
  getTerminalMarket,
  getTerminalTokenSecurity,
  type TerminalDefinition,
  type TerminalHolders,
  type TerminalMarket,
  type TerminalTrades,
} from '@sushiswap/graph-client/data-api'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { validatedKey } from './definition'
import { HolderInsights } from './holders/holder-insights'
import { HolderTable } from './holders/holder-table'
import { BasicInfo } from './market/basic-info'
import { MarketActivity } from './market/market-activity'
import { PoolHeader } from './market/pool-header'
import { PoolDataProvider, usePoolTrades } from './pool-data-provider'

vi.mock('@sushiswap/graph-client/data-api', () => ({
  getTerminalMarket: vi.fn(),
  getTerminalHolders: vi.fn(),
  getTerminalTokenSecurity: vi.fn(),
  getTerminalTrades: vi.fn(),
}))
vi.mock('src/lib/constants', () => ({
  SUSHI_DATA_API_HOST: 'https://data.example',
}))
vi.mock('@sushiswap/ui', async (importOriginal) => {
  const ui = await importOriginal<typeof import('@sushiswap/ui')>()
  return { ...ui, Currency: { Icon: () => null } }
})

const chainId = 4663
const token0 = {
  address: '0x0000000000000000000000000000000000000001',
  name: 'Quote',
  symbol: 'QUOTE',
  decimals: 18,
} as const
const token1 = {
  address: '0x0000000000000000000000000000000000000002',
  name: 'Base',
  symbol: 'BASE',
  decimals: 18,
} as const
const definition: TerminalDefinition = {
  __typename: 'TerminalUniswapV3Pool',
  key: validatedKey(chainId, '4663:0x0000000000000000000000000000000000000003'),
  address: '0x0000000000000000000000000000000000000003',
  chainId,
  dex: 'sushi',
  deployment: 'sushiswap-v3',
  fee: { rate: 3000 },
  quoteToken: token0.address,
  token0,
  token1,
}
const initialMarket: TerminalMarket = {
  asOf: 100,
  streamCursor: 'market',
  price0Usd: 1,
  price1Usd: 2,
  marketCap0Usd: null,
  marketCap1Usd: null,
  tvlUsd: 90,
  pool: { quoteToken: token0.address, token1: { address: token1.address } },
  windows: [],
}
const initialTrades: TerminalTrades = {
  endCursor: null,
  hasMore: false,
  totalCount: 0,
  streamCursor: 'tape',
  nodes: [],
}

class Source extends EventTarget {
  static instances: Source[] = []

  constructor(readonly url: URL) {
    super()
    Source.instances.push(this)
  }

  close() {}
}

let root: Root
let container: HTMLDivElement
let client: QueryClient

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

beforeEach(() => {
  vi.stubGlobal('EventSource', Source)
  vi.mocked(getTerminalMarket).mockResolvedValue(initialMarket)
  vi.mocked(getTerminalHolders).mockResolvedValue(null)
  vi.mocked(getTerminalTokenSecurity).mockResolvedValue({
    verified: null,
    firstBuyers: null,
    honeypot: null,
  })
  container = document.createElement('div')
  root = createRoot(container)
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(() => {
  act(() => root.unmount())
  client.clear()
  Source.instances = []
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

function stat(label: string) {
  return Array.from(container.querySelectorAll('dt')).find(
    (element) => element.textContent === label,
  )?.nextElementSibling?.textContent
}

async function renderPool(children: ReactNode, trades = initialTrades) {
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>
        <PoolDataProvider
          {...{ chainId, definition, initialMarket }}
          initialTrades={trades}
        >
          {children}
        </PoolDataProvider>
      </QueryClientProvider>,
    ),
  )
}

function flushQueryUpdates(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

it('uses a live trade for the header price without letting a lagging market poll roll it back', async () => {
  await renderPool(<PoolHeader />)
  expect(stat('Price')).toBe('$2.00')

  const source = Source.instances.find(({ url }) =>
    url.pathname.endsWith('/trades'),
  )
  expect(source).toBeDefined()
  act(() => {
    source?.dispatchEvent(
      new MessageEvent('trade.update', {
        data: JSON.stringify({
          inserted: [
            {
              blockNumber: '1',
              logIndex: 0,
              timestamp: 99,
              amount0: '1',
              amount1: '-1',
              price0Usd: 1.1,
              price1Usd: 3,
              amountUsd: 3,
              transactionHash: `0x${'1'.repeat(64)}`,
              transactionSender: null,
            },
          ],
          corrected: [],
          streamCursor: 'live',
        }),
      }),
    )
  })
  expect(stat('Price')).toBe('$3.00')

  vi.mocked(getTerminalMarket).mockResolvedValue({
    ...initialMarket,
    asOf: 101,
    price1Usd: 2.5,
    tvlUsd: 100,
  })
  await act(async () => {
    await client.refetchQueries()
  })
  await act(flushQueryUpdates)
  expect(stat('Liquidity')).toBe('$100.00')
  expect(stat('Price')).toBe('$3.00')
})

it('reorients prices, market cap, activity and trades when the market changes quote token', async () => {
  const market = {
    ...initialMarket,
    marketCap0Usd: 70,
    marketCap1Usd: 80,
    windows: [
      {
        interval: 'FIVE_MINUTES',
        volumeUsd: 100,
        feesUsd: 1,
        tradeCount: 10,
        unpricedCount: 0,
        buyCount0: 2,
        buyVolume0Usd: 25,
      },
    ],
  } satisfies TerminalMarket
  function TradeReadout() {
    const { rows } = usePoolTrades()
    const trade = rows[0]
    return trade ? (
      <output data-test-trade>
        {trade.isBuy ? 'buy' : 'sell'} {trade.baseAmount.toString()} at{' '}
        {trade.basePriceUsd}
      </output>
    ) : null
  }

  vi.mocked(getTerminalMarket).mockResolvedValue(market)
  await renderPool(
    <>
      <PoolHeader />
      <MarketActivity />
      <TradeReadout />
    </>,
    {
      ...initialTrades,
      totalCount: 1,
      nodes: [
        {
          blockNumber: '1',
          logIndex: 0,
          timestamp: 99,
          amount0: '3',
          amount1: '-2',
          price0Usd: 1.1,
          price1Usd: 2.2,
          amountUsd: 3,
          transactionHash: `0x${'1'.repeat(64)}`,
          transactionSender: null,
        },
      ],
    },
  )
  async function refreshMarket() {
    await act(async () => {
      await client.refetchQueries()
    })
    await act(flushQueryUpdates)
  }

  await refreshMarket()
  expect(stat('Price')).toBe('$2.00')
  expect(stat('Market cap')).toBe('$80.00')
  expect(container.querySelector('[data-test-trade]')?.textContent).toBe(
    'buy -2 at 2.2',
  )
  expect(
    container.querySelector('[aria-label="75% of 5m volume is buys"]'),
  ).not.toBeNull()

  vi.mocked(getTerminalMarket).mockResolvedValue({
    ...market,
    pool: { ...market.pool, quoteToken: token1.address },
  })
  await refreshMarket()
  expect(stat('Price')).toBe('$1.00')
  expect(stat('Market cap')).toBe('$70.00')
  expect(container.querySelector('[data-test-trade]')?.textContent).toBe(
    'sell 3 at 1.1',
  )
  expect(
    container.querySelector('[aria-label="25% of 5m volume is buys"]'),
  ).not.toBeNull()
})

it('keeps holder data live even before the insights panel mounts', async () => {
  const snapshot = {
    holderCount: 8,
    supply: '10000000000000000000',
    burned: '2000000000000000000',
    top10Balance: '7000000000000000000',
    streamCursor: 'holders',
    holders: { endCursor: null, hasMore: false, nodes: [] },
  } satisfies TerminalHolders
  vi.mocked(getTerminalHolders).mockResolvedValue(snapshot)
  await renderPool(<BasicInfo />)
  await act(flushQueryUpdates)
  expect(stat('Total supply')).toBe('10')

  const holderSources = () =>
    Source.instances.filter(({ url }) => url.pathname.endsWith('/holders'))
  const source = holderSources()[0]
  expect(source?.url.searchParams.get('token')).toBe(token1.address)
  await act(async () => {
    source?.dispatchEvent(
      new MessageEvent('holders.update', {
        data: JSON.stringify({
          streamCursor: 'live-holders',
          tokenHolders: {
            ...snapshot,
            holderCount: 9,
            supply: '12000000000000000000',
            burned: '3000000000000000000',
            top10Balance: '6000000000000000000',
          },
        }),
      }),
    )
  })
  await act(flushQueryUpdates)
  expect(stat('Total supply')).toBe('12')
  expect(getTerminalTokenSecurity).not.toHaveBeenCalled()

  vi.mocked(getTerminalTokenSecurity).mockResolvedValue({
    verified: true,
    firstBuyers: { count: 100, holding: 24 },
    honeypot: {
      status: 'HONEYPOT',
      reasons: ['SELL_BLOCKED'],
      buyTax: 0,
      sellTax: 0.75,
      transferTax: null,
      holdersChecked: 5,
      holdersBlocked: 4,
      buyers: 30,
      sellers: 2,
      powers: ['FEES'],
      proxy: 'EIP1967',
      rulesSource: null,
      blockNumber: '123',
      checkedAt: 1_700_000_000,
      override: null,
    },
  })
  await renderPool(
    <>
      <BasicInfo />
      <HolderInsights />
    </>,
  )
  await act(flushQueryUpdates)
  expect(getTerminalTokenSecurity).toHaveBeenCalledExactlyOnceWith({
    chainId,
    token: token1.address,
  })
  expect(stat('Holders')).toBe('9')
  expect(stat('Top 10')).toBe('50%')
  expect(stat('Burned')).toBe('25%')
  expect(stat('Snipers')).toBe('24 / 100')
  expect(stat('Verified')).toBe('Yes')
  expect(stat('Security scan')).toBe('Honeypot detected')
  const securityTrigger = Array.from(container.querySelectorAll('button')).find(
    (button) => button.textContent === 'Honeypot detected',
  )
  expect(securityTrigger?.getAttribute('aria-expanded')).toBe('false')
  const pointerOver = new MouseEvent('pointerover', { bubbles: true })
  Object.defineProperty(pointerOver, 'pointerType', { value: 'mouse' })
  await act(async () => securityTrigger?.dispatchEvent(pointerOver))
  expect(securityTrigger?.getAttribute('aria-expanded')).toBe('true')
  const details = document.querySelector(
    '[role="dialog"][aria-label="Token security check"]',
  )
  expect(details?.textContent).toContain('A fresh wallet could not sell')
  expect(details?.textContent).toContain('Sell tax75%')
  expect(details?.textContent).toContain('Holders unable to sell4 / 5')
  expect(details?.textContent).toContain('Change fees')
  expect(details?.querySelector('button')).toBeNull()
  const click = new MouseEvent('click', { bubbles: true, cancelable: true })
  Object.defineProperty(click, 'pointerType', { value: 'mouse' })
  await act(async () => securityTrigger?.dispatchEvent(click))
  expect(securityTrigger?.getAttribute('aria-expanded')).toBe('true')
  const pointerOut = new MouseEvent('pointerout', { bubbles: true })
  Object.defineProperty(pointerOut, 'pointerType', { value: 'mouse' })
  vi.useFakeTimers()
  try {
    await act(async () => {
      securityTrigger?.dispatchEvent(pointerOut)
      vi.advanceTimersByTime(200)
    })
  } finally {
    vi.useRealTimers()
  }
  expect(securityTrigger?.getAttribute('aria-expanded')).toBe('false')
  await act(async () => securityTrigger?.click())
  expect(securityTrigger?.getAttribute('aria-expanded')).toBe('true')
  expect(
    container
      .querySelector('a[href^="https://repo.sourcify.dev/"]')
      ?.getAttribute('href'),
  ).toBe(`https://repo.sourcify.dev/${chainId}/${token1.address}`)
  expect(holderSources()).toHaveLength(1)
})

it('distinguishes an unknown sniper balance from zero and verification from holder availability', async () => {
  vi.mocked(getTerminalTokenSecurity).mockResolvedValue({
    verified: false,
    firstBuyers: { count: 8, holding: null },
    honeypot: null,
  })
  await renderPool(<HolderInsights />)
  await act(flushQueryUpdates)

  expect(stat('Holders')).toBe('—')
  expect(stat('Snipers')).toBe('— / 8')
  expect(stat('Verified')).toBe('No')
  expect(stat('Security scan')).toBe('—')
  expect(
    container.querySelector('a[href^="https://repo.sourcify.dev/"]'),
  ).toBeNull()
})

it('keeps the holders scroller and its offset when a live snapshot arrives', async () => {
  const snapshot = {
    holderCount: 50,
    supply: '10000000000000000000',
    burned: '0',
    top10Balance: '2000000000000000000',
    streamCursor: 'before',
    holders: {
      endCursor: null,
      hasMore: false,
      nodes: Array.from({ length: 50 }, (_, index) => ({
        holder: `0x${(index + 1).toString(16).padStart(40, '0')}` as const,
        balance: '200000000000000000',
      })),
    },
  } satisfies TerminalHolders
  vi.mocked(getTerminalHolders).mockResolvedValue(snapshot)
  await renderPool(<HolderTable />)
  await act(flushQueryUpdates)

  const getScroller = () =>
    container.querySelector<HTMLDivElement>(
      'div.overflow-auto[class*="max-h-"]',
    )
  const scroller = getScroller()
  if (!scroller) throw new Error('Missing holders scroller')
  scroller.scrollTop = 320

  const source = Source.instances.find(({ url }) =>
    url.pathname.endsWith('/holders'),
  )
  if (!source) throw new Error('Missing holders stream')
  await act(async () => {
    source.dispatchEvent(
      new MessageEvent('holders.update', {
        data: JSON.stringify({
          streamCursor: 'after',
          tokenHolders: { ...snapshot, holderCount: 51 },
        }),
      }),
    )
  })
  await act(flushQueryUpdates)

  expect(getScroller()?.scrollTop).toBe(320)
  expect(getScroller()).toBe(scroller)
})
