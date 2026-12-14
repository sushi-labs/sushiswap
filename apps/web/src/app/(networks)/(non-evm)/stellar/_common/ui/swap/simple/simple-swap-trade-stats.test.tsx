/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { STELLAR_USDC, STELLAR_XLM, StellarChainId } from 'sushi/stellar'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SimpleSwapTradeStats } from './simple-swap-trade-stats'

const { state, account, bestRoute, simulate, feeStats, price } = vi.hoisted(
  () => ({
    state: vi.fn(),
    account: vi.fn(),
    bestRoute: vi.fn(),
    simulate: vi.fn(),
    feeStats: vi.fn(),
    price: vi.fn(),
  }),
)
vi.mock('src/lib/wallet/hooks/use-account', () => ({ useAccount: account }))
vi.mock('~stellar/swap/lib/hooks', () => ({ useBestRoute: bestRoute }))
vi.mock('~stellar/_common/lib/services/swap-service', () => ({
  simulateSwapFee: simulate,
}))
vi.mock('~stellar/_common/lib/soroban/client', () => ({
  SorobanClient: { getFeeStats: feeStats },
}))
vi.mock(
  '~evm/_common/ui/price-provider/price-provider/use-currency-price',
  () => ({
    useCurrencyPrice: price,
  }),
)
vi.mock('./simple-swap-provider/simple-swap-provider', () => ({
  useSimpleSwapState: state,
}))
vi.mock('src/lib/hooks/use-slippage-tolerance', () => ({
  useSlippageTolerance: () => [undefined, { slippageTolerance: '0.5' }],
}))

const quote = {
  token0: STELLAR_XLM[StellarChainId.STELLAR],
  token1: STELLAR_USDC[StellarChainId.STELLAR],
  amountIn: 40_000_000n,
  outputAmount: 10_000_000n,
  priceImpact: 1.25,
  error: '',
  isLoadingPrice: false,
  isPriceFetching: false,
}
const wallet = 'GCOBBPEQOWGFBGHOXJBAH2XENGVSLM72S32S5YARQ5OIES5O6FGEYARQ'
const route = {
  route: [quote.token0.address, quote.token1.address],
  pools: ['CPOOL'],
  fees: [500],
  amountOut: quote.outputAmount,
}
let container: HTMLDivElement
let root: Root
let client: QueryClient

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  client = new QueryClient()
  bestRoute.mockReturnValue({ route })
  simulate.mockResolvedValue({ resourceFee: 199_900n, maxFee: 299_900n })
  feeStats.mockResolvedValue({ sorobanInclusionFee: { p50: '100' } })
  price.mockReturnValue({ data: 0.2 })
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  container = document.createElement('div')
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  client.clear()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function render(overrides: Partial<typeof quote> = {}) {
  state.mockReturnValue({ ...quote, ...overrides })
  act(() =>
    root.render(
      <QueryClientProvider client={client}>
        <SimpleSwapTradeStats />
      </QueryClientProvider>,
    ),
  )
  return container.querySelector<HTMLButtonElement>(
    'button[aria-label="Toggle Swap Details"]',
  )
}

async function settleFee(): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1)
  })
}

it('shows the simulated resource fee plus median inclusion in USD and XLM', async () => {
  account.mockReturnValue(wallet)
  const toggle = render()
  act(() => toggle?.click())
  expect(toggle?.getAttribute('aria-expanded')).toBe('true')
  await settleFee()
  expect(simulate).toHaveBeenCalledExactlyOnceWith(
    wallet,
    expect.objectContaining({
      path: route.route,
      pools: route.pools,
      fees: route.fees,
      recipient: wallet,
      amountIn: quote.amountIn,
      amountOutMinimum: 9_950_000n,
    }),
  )
  expect(container.firstElementChild?.textContent).toContain('$0.004')
  expect(container.textContent).toContain('Est. network fee0.02 XLM ($0.004)')
  expect(toggle?.getAttribute('aria-expanded')).toBe('true')

  // A new amount must not reuse the first simulation while it loads.
  render({ amountIn: 80_000_000n })
  expect(container.textContent).not.toContain('$0.004')
  await settleFee()
  expect(simulate).toHaveBeenCalledTimes(2)
  expect(feeStats).toHaveBeenCalledTimes(1)
})

it('uses XLM when the USD price is missing', async () => {
  account.mockReturnValue(wallet)
  price.mockReturnValue({ data: undefined })
  render()
  await settleFee()
  expect(container.firstElementChild?.textContent).toContain('0.02 XLM')
  expect(container.textContent).not.toContain('$')
})

it('passes the execution minimum to the simulator for a one-unit quote', async () => {
  account.mockReturnValue(wallet)
  bestRoute.mockReturnValue({ route: { ...route, amountOut: 1n } })
  render({ outputAmount: 1n })
  await settleFee()
  expect(simulate).toHaveBeenCalledExactlyOnceWith(
    wallet,
    expect.objectContaining({ amountOutMinimum: 1n }),
  )
})

it.each([undefined, '200000'])(
  'labels the maximum when the median is %s',
  async (p50) => {
    account.mockReturnValue(wallet)
    if (p50) feeStats.mockResolvedValue({ sorobanInclusionFee: { p50 } })
    else feeStats.mockRejectedValue(new Error('Stats unavailable'))
    render()
    await settleFee()
    expect(container.firstElementChild?.textContent).toContain('≤ $0.006')
    expect(container.textContent).toContain('Max. network fee0.02999 XLM')
  },
)

it('keeps details usable after a failed simulation', async () => {
  account.mockReturnValue(wallet)
  simulate.mockRejectedValue(new Error('Insufficient balance'))
  const toggle = render()
  await settleFee()
  expect(container.firstElementChild?.textContent).toContain('N/A')
  act(() => toggle?.click())
  expect(toggle?.getAttribute('aria-expanded')).toBe('true')
  expect(container.textContent).toContain('Estimate unavailable')
})

it('skips fee requests without a connected wallet and a matching quote', () => {
  render()
  expect(container.textContent).toContain('Connect wallet to estimate')
  account.mockReturnValue(wallet)
  render({ isPriceFetching: true })
  render({ amountIn: 0n })
  render({ outputAmount: 1n })
  render({ error: 'No route' })
  expect(simulate).not.toHaveBeenCalled()
  expect(feeStats).not.toHaveBeenCalled()
})

it('toggles the Stellar quote details independently of the exchange rate', () => {
  const toggle = render()
  const details = container.querySelector(
    `[id="${toggle?.getAttribute('aria-controls')}"]`,
  )
  expect(toggle?.getAttribute('aria-expanded')).toBe('false')
  expect(details?.getAttribute('aria-hidden')).toBe('true')
  expect(container.textContent).toContain('1 USDC = 4 XLM')

  act(() => toggle?.click())
  expect(toggle?.getAttribute('aria-expanded')).toBe('true')
  expect(details?.getAttribute('aria-hidden')).toBe('false')
  expect(details?.textContent).toContain('Price impact-1.25%')
  expect(details?.textContent).toContain('Est. received1.000000 USDC')
  expect(details?.textContent).toContain(
    'Min. received after slippage0.995000 USDC',
  )

  act(() =>
    container
      .querySelector<HTMLButtonElement>('[aria-label="Invert exchange rate"]')
      ?.click(),
  )
  expect(container.textContent).toContain('1 XLM = 0.25 USDC')
  expect(toggle?.getAttribute('aria-expanded')).toBe('true')
  act(() => toggle?.click())
  expect(details?.getAttribute('aria-hidden')).toBe('true')
})

it('preserves the expanded state while refreshing the quote', () => {
  const toggle = render()
  act(() => toggle?.click())
  expect(render({ isPriceFetching: true })).toBeNull()
  expect(container.textContent).not.toContain('1 USDC = 4 XLM')
  expect(render()?.getAttribute('aria-expanded')).toBe('true')
})

it.each([{ amountIn: 0n }, { outputAmount: 0n }, { error: 'No route' }])(
  'resets the expanded details when the quote becomes invalid (%o)',
  (overrides) => {
    const toggle = render()
    act(() => toggle?.click())
    expect(render(overrides)).toBeNull()
    expect(render()?.getAttribute('aria-expanded')).toBe('false')
  },
)
