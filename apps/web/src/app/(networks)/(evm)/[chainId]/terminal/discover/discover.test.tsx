/** @vitest-environment jsdom */
import {
  getTerminalDiscoverPools,
  type TerminalDiscoverPools,
  type TerminalPoolKey,
} from '@sushiswap/graph-client/data-api'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ComponentProps, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { validatedKey } from '../pool/[poolKey]/definition'
import { Discover } from './discover'
import type { DiscoverToolbar } from './discover-toolbar'

vi.mock('@sushiswap/graph-client/data-api', () => ({
  getTerminalDiscoverPools: vi.fn(),
}))
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(location.search),
}))
vi.mock('../_ui/terminal-search', () => ({ SEARCH_PARAM: 'q' }))
vi.mock('../_ui/mobile-rows-skeleton', () => ({
  MobileRowsSkeleton: () => null,
}))
vi.mock('../_ui/table-card', () => ({
  TableCard: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('./discover-columns', () => ({
  DISCOVER_TABLE: { skeletonRowCount: 25 },
  discoverColumns: () => [],
}))
vi.mock('./discover-toolbar', () => ({
  DEFAULT_INTERVAL: { key: 'ONE_DAY', label: '24h' },
  DiscoverToolbar: ({
    onTabChange,
  }: ComponentProps<typeof DiscoverToolbar>) => (
    <>
      <button type="button" onClick={() => onTabChange?.('top')}>
        Top
      </button>
      <button type="button" onClick={() => onTabChange?.('trending')}>
        Trending
      </button>
    </>
  ),
  quickBuyAmount: () => '0.1',
}))
vi.mock('./quick-buy', () => ({ QuickBuy: () => null }))
vi.mock('@sushiswap/ui', () => ({
  Button: ({ children, disabled, onClick }: ComponentProps<'button'>) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  ResponsiveDataTable: ({ data }: { data: TerminalDiscoverPools['nodes'] }) => (
    <output>{data.map((row) => row.pool.key).join(',')}</output>
  ),
}))

function page(
  key: TerminalPoolKey,
  endCursor: string | null,
): TerminalDiscoverPools {
  const token = {
    address: '0x0000000000000000000000000000000000000001',
    name: 'Token',
    symbol: 'T',
    decimals: 18,
  } as const
  return {
    endCursor,
    hasMore: endCursor !== null,
    nodes: [
      {
        pool: {
          __typename: 'TerminalUniswapV3Pool',
          key,
          deployment: 'sushiswap-v3',
          dex: 'sushi',
          quoteToken: token.address,
          fee: { rate: 3000 },
          token0: token,
          token1: token,
        },
        buys: 0,
        holders: null,
        sparkline: [],
        priceChangePercent: null,
        marketCapUsd: null,
        volumeUsd: 0,
        tradeCount: 0,
        price0Usd: null,
        price1Usd: null,
        tvlUsd: null,
      },
    ],
  }
}

const keys = {
  first: fixturePoolKey('1'),
  updated: fixturePoolKey('2'),
  second: fixturePoolKey('3'),
  fresh: fixturePoolKey('4'),
  result: fixturePoolKey('5'),
  old: fixturePoolKey('6'),
}

function fixturePoolKey(suffix: string): TerminalPoolKey {
  return validatedKey(4663, `4663:0x${suffix.padStart(40, '0')}`)
}

const first = page(keys.first, 'cursor-1')
const getPools = vi.mocked(getTerminalDiscoverPools)
let client: QueryClient
let container: HTMLDivElement
let root: Root
let intersect: () => void

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        intersect = () => callback([{ isIntersecting: true }])
      }
      observe() {}
      disconnect() {}
    },
  )
  client = new QueryClient()
  container = document.createElement('div')
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  client.clear()
  history.replaceState(null, '', '/')
  getPools.mockReset()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function render() {
  act(() =>
    root.render(
      <QueryClientProvider client={client}>
        <Discover chainId={4663} root="/robinhood/terminal" initial={first} />
      </QueryClientProvider>,
    ),
  )
}

async function settle(ms = 5) {
  await act(() => vi.advanceTimersByTimeAsync(ms))
}

function findButton(label: string) {
  return [...container.querySelectorAll('button')].find(
    (item) => item.textContent === label,
  )
}

function click(label: string) {
  const button = findButton(label)
  if (!button) throw new Error(`Missing button: ${label}`)
  act(() => button.click())
}

it('polls the first page and freezes its ranking after appending the next page', async () => {
  getPools
    .mockResolvedValueOnce(page(keys.updated, 'cursor-2'))
    .mockResolvedValueOnce(page(keys.second, null))
  render()
  await settle(30_005)
  expect(container.querySelector('output')?.textContent).toBe(keys.updated)
  expect(getPools.mock.calls[0]?.[0].launchPoolsOnly).toBeUndefined()
  act(intersect)
  await settle()
  expect(getPools).toHaveBeenLastCalledWith(
    expect.objectContaining({ after: 'cursor-2' }),
  )
  expect(container.querySelector('output')?.textContent).toBe(
    [keys.updated, keys.second].join(','),
  )
  expect(findButton('Load more pools')).toBeUndefined()
  await settle(65_000)
  expect(getPools).toHaveBeenCalledTimes(2)
})

it('preserves rows on errors, retries transient failures and restarts an expired ranking', async () => {
  getPools
    .mockResolvedValueOnce(page(keys.second, 'cursor-2'))
    .mockRejectedValueOnce(new Error('Network error'))
    .mockRejectedValueOnce(
      new Error('Ranking expired. Refresh the first page.'),
    )
    .mockResolvedValueOnce(page(keys.fresh, null))
  render()
  click('Load more pools')
  await settle()
  act(intersect)
  await settle()
  expect(container.querySelector('output')?.textContent).toBe(
    [keys.first, keys.second].join(','),
  )
  click('Try again')
  await settle()
  expect(container.querySelector('output')?.textContent).toBe(
    [keys.first, keys.second].join(','),
  )
  click('Refresh rankings')
  await settle()
  expect(getPools.mock.calls.map(([args]) => args.after)).toEqual([
    'cursor-1',
    'cursor-2',
    'cursor-2',
    null,
  ])
  expect(container.querySelector('output')?.textContent).toBe(keys.fresh)
})

it('starts a new search at the first page while an older load is in flight', async () => {
  const pending = Promise.withResolvers<TerminalDiscoverPools>()
  getPools
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(page(keys.result, null))
  render()
  act(intersect)
  await settle()
  expect(container.querySelector('output')?.textContent).toBe(keys.first)
  expect(container.querySelector('[role="status"]')?.textContent).toContain(
    'Loading more pools',
  )
  expect(findButton('Load more pools')).toBeUndefined()
  history.replaceState(null, '', '?q=token')
  render()
  await settle()
  await act(async () => pending.resolve(page(keys.old, null)))
  await settle()
  expect(getPools).toHaveBeenLastCalledWith(
    expect.objectContaining({ search: 'token', after: null }),
  )
  expect(container.querySelector('output')?.textContent).toBe(keys.result)
  expect(container.querySelector('[role="status"]')).toBeNull()
})

it('fetches and paginates Trending separately from the seeded Top ranking', async () => {
  getPools
    .mockResolvedValueOnce(page(keys.result, 'trending-cursor'))
    .mockResolvedValueOnce(page(keys.second, null))
  render()
  expect(getPools).not.toHaveBeenCalled()
  expect(container.querySelector('output')?.textContent).toBe(keys.first)

  click('Trending')
  expect(container.querySelector('output')?.textContent).toBe('')
  await settle()
  expect(container.querySelector('output')?.textContent).toBe(keys.result)
  click('Load more pools')
  await settle()
  expect(
    getPools.mock.calls.map(([args]) => [args.launchPoolsOnly, args.after]),
  ).toEqual([
    [true, null],
    [true, 'trending-cursor'],
  ])
  expect(container.querySelector('output')?.textContent).toBe(
    [keys.result, keys.second].join(','),
  )

  click('Top')
  expect(container.querySelector('output')?.textContent).toBe(keys.first)
  expect(getPools).toHaveBeenCalledTimes(2)
})
