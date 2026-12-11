/** @vitest-environment jsdom */

import { SlippageToleranceStorageKey } from '@sushiswap/hooks'
import { act, type ComponentType, type PropsWithChildren } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Amount } from 'sushi'
import {
  EvmChainId,
  type EvmCurrency,
  EvmNative,
  EvmToken,
  evmNativeAddress,
} from 'sushi/evm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MarketOrder } from './market-order'

const native = EvmNative.fromChainId(EvmChainId.ETHEREUM)
const token = new EvmToken({
  address: '0x0000000000000000000000000000000000000001',
  chainId: EvmChainId.ETHEREUM,
  decimals: 18,
  symbol: 'TOKEN',
  name: 'Token',
})
const mocks = vi.hoisted(() => ({
  state: vi.fn(),
  quote: vi.fn(),
  balance: vi.fn(),
  setSwapAmount: vi.fn(),
  terminalWallet: vi.fn(),
  connect: vi.fn(),
}))
vi.mock('@sushiswap/ui', async (importOriginal) => {
  const ui = await importOriginal<typeof import('@sushiswap/ui')>()
  return { ...ui, Currency: { Icon: () => null } }
})
vi.mock('~evm/_common/ui/balance-provider/use-balance', () => ({
  useAmountBalance: mocks.balance,
}))
vi.mock(
  '~evm/[chainId]/(trade)/swap/_ui/derivedstate-simple-swap-provider',
  () => ({
    useDerivedStateSimpleSwap: mocks.state,
    useSimpleSwapTradeQuote: mocks.quote,
  }),
)
vi.mock('~evm/[chainId]/(trade)/swap/_ui/simple-swap-trade-button', () => ({
  SimpleSwapTradeButton: ({
    ConnectionCheck,
  }: {
    ConnectionCheck: ComponentType<PropsWithChildren>
  }) => (
    <ConnectionCheck>
      <button type="button">Review</button>
    </ConnectionCheck>
  ),
}))
vi.mock('../../../_lib/terminal-wallet-provider', () => ({
  useTerminalWallet: mocks.terminalWallet,
}))
vi.mock(
  '~evm/[chainId]/(trade)/swap/_ui/simple-swap-trade-review-dialog/evm-simple-swap-trade-review-dialog',
  () => ({ EvmSimpleSwapTradeReviewDialog: () => null }),
)

let container: HTMLDivElement
let root: Root
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  localStorage.clear()
  mocks.quote.mockReturnValue({})
  mocks.balance.mockReturnValue({})
  mocks.setSwapAmount.mockClear()
  mocks.connect.mockClear()
  mocks.terminalWallet.mockReturnValue({ ready: true, connect: mocks.connect })
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

function renderOrder({
  sell = false,
  baseCurrency = token,
  swapAmount,
  quotePriceUsd = 2400,
}: {
  sell?: boolean
  baseCurrency?: EvmCurrency
  swapAmount?: Amount<EvmNative>
  quotePriceUsd?: number | null
} = {}): void {
  const quoteCurrency = baseCurrency.type === 'native' ? token : native
  mocks.state.mockReturnValue({
    state: {
      token0: sell ? baseCurrency : quoteCurrency,
      token1: sell ? quoteCurrency : baseCurrency,
      swapAmount,
      swapAmountString: swapAmount?.toString() ?? '',
      slippageToleranceOptions: {
        storageKey: SlippageToleranceStorageKey.TerminalSwap,
        defaultValue: 'AUTO',
      },
    },
    mutate: { setSwapAmount: mocks.setSwapAmount },
  })
  act(() => {
    root.render(
      <MarketOrder
        baseAddress={
          baseCurrency.type === 'native'
            ? evmNativeAddress
            : baseCurrency.address
        }
        basePriceUsd={0.000001}
        quotePriceUsd={quotePriceUsd}
      />,
    )
  })
}

it('shows the market exchange rate before a quote on both sides', () => {
  renderOrder()
  expect(container.textContent).toContain('Market rate: 1 ETH = 2.4B TOKEN')
  renderOrder({ sell: true })
  expect(container.textContent).toContain(
    'Market rate: 1 TOKEN = 0.0000000004167 ETH',
  )
})

it('requires the Terminal wallet before showing the review button', () => {
  renderOrder()
  const connect = Array.from(container.querySelectorAll('button')).find(
    (button) => button.textContent === 'Connect Terminal Wallet',
  )
  expect(connect).toBeDefined()
  expect(container.textContent).not.toContain('Review')
  act(() => connect?.click())
  expect(mocks.connect).toHaveBeenCalledOnce()

  mocks.terminalWallet.mockReturnValue({ address: token.address })
  renderOrder()
  expect(container.textContent).toContain('Review')
  expect(container.textContent).not.toContain('Connect Terminal Wallet')
})

function sellPresetButtons(): HTMLButtonElement[] {
  return Array.from(
    container.querySelectorAll('[aria-label="Sell amount presets"] button'),
  )
}

it.each([undefined, new Amount(token, 0n)])(
  'keeps sell presets visible but disabled without a positive balance',
  (balance) => {
    mocks.balance.mockReturnValue({ data: balance })
    renderOrder({ sell: true })

    const buttons = sellPresetButtons()
    expect(buttons.map((button) => button.textContent)).toEqual([
      '25%',
      '50%',
      '75%',
      'Max',
    ])
    expect(buttons.every((button) => button.disabled)).toBe(true)
  },
)

it('enables sell presets when the balance loads and fills the selected share', () => {
  renderOrder({ sell: true })

  mocks.balance.mockReturnValue({ data: new Amount(token, 40n * 10n ** 18n) })
  renderOrder({ sell: true })
  const buttons = sellPresetButtons()
  expect(buttons).toHaveLength(4)
  expect(buttons.every((button) => !button.disabled)).toBe(true)
  act(() => buttons.find((button) => button.textContent === '25%')?.click())
  expect(mocks.setSwapAmount).toHaveBeenCalledWith('10')
})

it('omits Max for native tokens even before a balance loads', () => {
  renderOrder({ sell: true, baseCurrency: native })
  expect(sellPresetButtons().map((button) => button.textContent)).toEqual([
    '25%',
    '50%',
    '75%',
  ])
})

it('uses the trade quote for the current amount and pair', () => {
  const swapAmount = new Amount(native, 10n ** 18n)
  mocks.quote.mockReturnValue({
    data: {
      amountIn: swapAmount,
      amountOut: new Amount(token, 2n * 10n ** 27n),
    },
  })
  renderOrder({ swapAmount })
  expect(container.textContent).toContain('Quoted rate: 1 ETH = 2B TOKEN')
  renderOrder()
  expect(container.textContent).toContain('Market rate: 1 ETH = 2.4B TOKEN')
})

it('does not present a market estimate for an unrelated payment token', () => {
  renderOrder({ quotePriceUsd: null })
  expect(container.textContent).toContain('Market rate: —')
})

it('keeps the terminal preference separate from regular swap slippage', () => {
  localStorage.setItem(SlippageToleranceStorageKey.Swap, JSON.stringify('1'))
  renderOrder()
  expect(container.textContent).toContain('Slippage: Auto')

  localStorage.setItem(
    SlippageToleranceStorageKey.TerminalSwap,
    JSON.stringify('1.25'),
  )
  act(() => {
    window.dispatchEvent(new Event(SlippageToleranceStorageKey.TerminalSwap))
  })
  expect(container.textContent).toContain('Slippage: 1.25%')
})

it('uses Auto by default and opens slippage settings from the displayed value', async () => {
  renderOrder()
  const trigger = container.querySelector<HTMLButtonElement>(
    'button[aria-label="Slippage tolerance: Auto"]',
  )
  expect(trigger).not.toBeNull()
  await act(async () => trigger?.click())

  const auto = document.querySelector<HTMLButtonElement>('[role="switch"]')
  expect(auto?.getAttribute('aria-checked')).toBe('true')
  await act(async () => auto?.click())

  expect(auto?.getAttribute('aria-checked')).toBe('false')
  expect(trigger?.textContent).toBe('0.5%')

  await act(async () => auto?.click())
  expect(trigger?.textContent).toBe('Auto')
})
