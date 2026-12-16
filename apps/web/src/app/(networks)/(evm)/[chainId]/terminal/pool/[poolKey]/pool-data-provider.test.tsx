/** @vitest-environment jsdom */

import {
  getTerminalHolders,
  getTerminalHook,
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
import { HookInsights } from './hook/hook-insights'
import { HookRates } from './hook/hook-rates'
import { BasicInfo } from './market/basic-info'
import { MarketActivity } from './market/market-activity'
import { PoolHeader } from './market/pool-header'
import { PoolDataProvider, usePoolTrades } from './pool-data-provider'

vi.mock('@sushiswap/graph-client/data-api', () => ({
  getTerminalMarket: vi.fn(),
  getTerminalHolders: vi.fn(),
  getTerminalHook: vi.fn(),
  getTerminalTokenSecurity: vi.fn(),
  getTerminalTrades: vi.fn(),
}))
vi.mock('src/lib/wagmi/hooks/block/use-current-block-timestamp', () => ({
  useCurrentBlockTimestamp: () => ({ data: 1008n }),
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
  fee: 3000,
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

async function renderPool(
  children: ReactNode,
  trades = initialTrades,
  pool: TerminalDefinition = definition,
  market = initialMarket,
) {
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>
        <PoolDataProvider
          chainId={chainId}
          definition={pool}
          initialMarket={market}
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
      hookTrades: [],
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

it.each([true, false])(
  'orients hook rates, matches simulation by pool and hook and handles withdrawn predictions (token0 quote: %s)',
  async (quote0) => {
    const manager = definition.address
    const protocolPoolId = `0x${'1'.repeat(64)}` as const
    const key = validatedKey(chainId, `${chainId}:${manager}:${protocolPoolId}`)
    const pool = {
      ...definition,
      key,
      manager,
      protocolPoolId,
      tickSpacing: 60,
      __typename: 'TerminalUniswapV4Pool',
      fee: 0,
      hook: {
        address: token0.address,
        capabilities: [
          'SET_SWAP_FEE',
          'CHANGE_SWAP_AMOUNTS',
          'BLOCK_SWAPS',
          'BLOCK_LIQUIDITY_REMOVALS',
        ],
      },
    } satisfies TerminalDefinition
    const address = pool.hook.address
    const quoteToken = quote0 ? token0.address : token1.address
    const buy = {
      succeeded: true,
      poolFee: 0.003,
      extraCost: 0.02,
      filled: 0.8,
      gasSensitive: true,
    }
    const wrong = {
      pool: key,
      hook: address,
      blockNumberAdvanced: null,
      buy: { ...buy, extraCost: 0.98 },
      sell: null,
    }
    vi.mocked(getTerminalTokenSecurity).mockResolvedValue({
      verified: true,
      firstBuyers: null,
      honeypot: {
        hookTrades: [
          { ...wrong, pool: definition.key },
          { ...wrong, hook: manager },
          {
            ...wrong,
            buy: quote0 ? buy : { ...buy, filled: 0 },
            sell: quote0 ? { ...buy, succeeded: false } : null,
          },
        ],
        status: 'CAUTION',
        reasons: [],
        buyTax: 0.7,
        sellTax: null,
        transferTax: null,
        holdersChecked: 0,
        holdersBlocked: 0,
        buyers: 0,
        sellers: 0,
        powers: [],
        proxy: null,
        rulesSource: null,
        blockNumber: '123',
        checkedAt: 1_700_000_000,
        override: null,
      },
    })
    vi.mocked(getTerminalHook).mockResolvedValue({
      address,
      description:
        'This hook adjusts the swap fee based on recent trading activity.',
      streamCursor: 'hook-1',
      swapFee: {
        lastRate: 5000,
        nextRate: {
          zeroForOne: [{ op: 'CONST', args: [], value: '3000' }],
          oneForZero: [{ op: 'CONST', args: [], value: '10000' }],
        },
      },
      charge: {
        currency: token1.address,
        rate: [{ op: 'TIMESTAMP', args: [], value: null }],
      },
      info: {
        poolCount: 3,
        firstSeenBlock: '42',
        contract: {
          freshness: 'CURRENT',
          observedAt: 1700000200,
          observedBlock: '150',
          proxy: 'EIP1967',
          owner: { address: manager, kind: 'ACCOUNT' },
          sourceMatch: 'SOURCIFY_EXACT',
          implementation: token1.address,
          beacon: null,
          codeHash: protocolPoolId,
        },
      },
    })
    vi.mocked(getTerminalMarket).mockResolvedValue({
      ...initialMarket,
      pool: { ...initialMarket.pool, quoteToken },
    })
    await renderPool(
      <>
        <HookInsights hook={pool.hook} />
        <HolderInsights />
        <BasicInfo />
      </>,
      initialTrades,
      pool,
      { ...initialMarket, pool: { ...initialMarket.pool, quoteToken } },
    )
    await act(flushQueryUpdates)
    expect(getTerminalTokenSecurity).toHaveBeenCalledOnce()
    expect(stat('Pool fee')).toBe('Dynamic fee')
    expect(stat('Est. buy fee')).toBe(quote0 ? '0.3%' : '1%')
    expect(stat('Est. sell fee')).toBe(quote0 ? '1%' : '0.3%')
    expect(stat('Est. hook charge')).toBe('0.1008% BASE')
    expect(container.textContent).toContain(
      'This hook adjusts the swap fee based on recent trading activity.',
    )
    expect(container.textContent).not.toMatch(/Live|Connecting/)
    const explorer = container.querySelector('h2 a')
    expect(explorer?.getAttribute('href')).toContain(`/address/${address}`)
    expect(explorer?.classList.contains('text-muted-foreground')).toBe(true)
    expect(explorer?.querySelector('svg')).toBeTruthy()
    expect(explorer?.getAttribute('title')).toContain('explorer')
    expect(container.textContent).toContain(
      quote0 ? 'Simulated sell failed' : 'Simulated buy had no fill',
    )
    expect(container.querySelector('table')).toBeNull()
    const trigger = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent === 'Security details',
    )
    expect(trigger?.getAttribute('aria-expanded')).toBe('false')
    if (quote0) {
      const hover = new MouseEvent('pointerover', { bubbles: true })
      Object.defineProperty(hover, 'pointerType', { value: 'mouse' })
      await act(async () => trigger?.dispatchEvent(hover))
    } else {
      await act(async () => trigger?.click())
    }
    const details = document.querySelector(
      '[role="dialog"][aria-label="Pool hook security details"]',
    )
    expect(details?.textContent).toContain('Block liquidity withdrawals')
    expect(details?.textContent).not.toMatch(/Technical details|Code hash/)
    expect(details?.querySelector('details')).toBeNull()
    expect(details?.textContent).toContain('Observation block150')
    expect(details?.textContent).toContain('Block 123')
    const rows = details?.querySelectorAll('tbody tr') ?? []
    expect(rows).toHaveLength(quote0 ? 2 : 1)
    expect(rows[0]?.textContent).toBe(quote0 ? 'Buy80%0.3%2%' : 'BuyNo fill——')
    if (quote0) expect(rows[1]?.textContent).toBe('SellFailed——')
    const source = Source.instances.find(({ url }) =>
      url.pathname.endsWith('/hooks'),
    )
    expect(source?.url.searchParams.get('pool')).toBe(key)
    await act(async () => {
      source?.dispatchEvent(
        new MessageEvent('hook.update', {
          data: JSON.stringify({
            streamCursor: 'hook-1',
            swapFee: { lastRate: 2500, nextRate: null },
            charge: null,
          }),
        }),
      )
      await flushQueryUpdates()
    })
    expect(stat('Last swap fee')).toBe('0.25%')
    expect(stat('Est. buy fee')).toBeUndefined()
    expect(stat('Est. hook charge')).toBe('—')
    await act(async () => {
      source?.dispatchEvent(new Event('hook.reset'))
      await flushQueryUpdates()
    })
    expect(getTerminalHook).toHaveBeenCalledTimes(2)
    expect(stat('Est. hook charge')).toBe('0.1008% BASE')
  },
)

it.each([
  [true, '—'],
  [false, undefined],
])(
  'shows an unknown hook charge but hides an impossible one (can charge: %s)',
  async (canCharge, expected) => {
    await renderPool(
      <HookRates
        canCharge={canCharge}
        charge={null}
        swapFee={{ lastRate: 2500, nextRate: null }}
      />,
    )
    expect(stat('Est. hook charge')).toBe(expected)
  },
)
