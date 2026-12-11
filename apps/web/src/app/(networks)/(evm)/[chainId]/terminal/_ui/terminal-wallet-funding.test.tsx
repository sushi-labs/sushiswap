/** @vitest-environment jsdom */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { EvmAddress } from 'sushi/evm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { TerminalWalletFunding } from './terminal-wallet-funding'

const { useBalance, useTerminalPortfolio } = vi.hoisted(() => ({
  useBalance: vi.fn(),
  useTerminalPortfolio: vi.fn(),
}))

vi.mock('wagmi', () => ({ useBalance }))
vi.mock('../_lib/use-terminal-portfolio', () => ({ useTerminalPortfolio }))
vi.mock('./terminal-deposit-dialog', () => ({
  TerminalDepositDialog: ({
    open,
    onOpenChange,
  }: {
    open: boolean
    onOpenChange(open: boolean): void
  }) =>
    open ? (
      <button type="button" onClick={() => onOpenChange(false)}>
        Close deposit
      </button>
    ) : null,
}))

const address = '0x0000000000000000000000000000000000000001'
const otherAddress = '0x0000000000000000000000000000000000000002'
const chainId = 4663
let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  window.localStorage.clear()
  container = document.createElement('div')
  root = createRoot(container)
  useBalance.mockReturnValue({ data: { value: 0n }, isPending: false })
  useTerminalPortfolio.mockReturnValue({
    data: { tokens: [] },
    isPending: false,
  })
})

afterEach(() => {
  act(() => root.unmount())
  vi.unstubAllGlobals()
})

function renderFunding({
  wallet = address,
  manualOpen = false,
  renderKey = 'first',
}: {
  wallet?: EvmAddress
  manualOpen?: boolean
  renderKey?: string
} = {}): void {
  act(() =>
    root.render(
      <TerminalWalletFunding
        key={renderKey}
        address={wallet}
        chainId={chainId}
        manualOpen={manualOpen}
        onClose={() => undefined}
      />,
    ),
  )
}

it('opens for an unfunded wallet, remembers dismissal and still opens manually', () => {
  renderFunding()
  expect(container.textContent).toBe('Close deposit')
  act(() => container.querySelector('button')?.click())
  expect(container.textContent).toBe('')

  renderFunding({ renderKey: 'return' })
  expect(container.textContent).toBe('')
  renderFunding({ renderKey: 'return', manualOpen: true })
  expect(container.textContent).toBe('Close deposit')

  renderFunding({ renderKey: 'other-wallet', wallet: otherAddress })
  expect(container.textContent).toBe('Close deposit')
})

it('waits for balances and remembers when a wallet has been funded', () => {
  useBalance.mockReturnValue({ isPending: true })
  renderFunding()
  expect(container.textContent).toBe('')

  useBalance.mockReturnValue({ data: { value: 10n }, isPending: false })
  renderFunding()
  expect(container.textContent).toBe('')

  useBalance.mockReturnValue({ data: { value: 0n }, isPending: false })
  renderFunding({ renderKey: 'return' })
  expect(container.textContent).toBe('')
})
