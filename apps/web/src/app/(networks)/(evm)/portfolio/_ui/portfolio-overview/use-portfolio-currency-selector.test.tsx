/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ms from 'ms'
import { Activity, act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { sendDrilldownLog } from 'src/lib/drilldown-log'
import {
  FiatCurrencyProvider,
  useFiatCurrency,
} from 'src/lib/fiat-currency/fiat-currency-context'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { usePortfolioCurrencySelector } from './use-portfolio-currency-selector'

vi.mock('src/lib/drilldown-log', () => ({
  sendDrilldownLog: vi.fn(async () => {}),
}))
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const address = '0x0000000000000000000000000000000000000001'
let client: QueryClient
let root: Root
let container: HTMLDivElement

function Selector() {
  const { open, onOpenChange } = usePortfolioCurrencySelector(address, false)
  const { formatFiat } = useFiatCurrency()
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => onOpenChange(true)}
    >
      {formatFiat(100)}
    </button>
  )
}

function render(mode: 'visible' | 'hidden'): void {
  act(() =>
    root.render(
      <QueryClientProvider client={client}>
        <Activity mode={mode}>
          <FiatCurrencyProvider>
            <Selector />
          </FiatCurrencyProvider>
        </Activity>
      </QueryClientProvider>,
    ),
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-18T23:30:00Z'))
  localStorage.setItem('sushi.display-currency', JSON.stringify('EUR'))
  client = new QueryClient()
  client.setQueryData(
    ['fiat-rates', 'USD'],
    [{ base: 'USD', quote: 'EUR', rate: 0.8, date: '2026-12-14' }],
  )
  container = document.createElement('div')
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  client.clear()
  localStorage.clear()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('closes the menu and counts a new visit when Next reveals the cached page', () => {
  render('visible')
  const button = container.querySelector('button')
  act(() => button?.click())
  expect(button?.getAttribute('aria-expanded')).toBe('true')
  render('hidden')
  render('visible')
  expect(button?.getAttribute('aria-expanded')).toBe('false')
  const visits = vi
    .mocked(sendDrilldownLog)
    .mock.calls.map(([{ dataForLog }]) => dataForLog)
    .filter(({ action }) => action === 'portfolio_currency_used')
  expect(visits).toHaveLength(2)
  expect(visits[1].view_id).not.toBe(visits[0].view_id)
})

it('stops using an expired quote when the hourly refresh fails', async () => {
  vi.stubGlobal('fetch', async () => new Response(null, { status: 503 }))
  render('visible')
  expect(container.textContent).toBe('€80.00')
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms('1h') + ms('2s'))
  })
  expect(container.textContent).toBe('$100.00')
  expect(localStorage.getItem('sushi.display-currency')).toBe(
    JSON.stringify('EUR'),
  )
})
