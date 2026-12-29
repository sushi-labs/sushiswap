/** @vitest-environment jsdom */

import type { VaultV1 } from '@sushiswap/graph-client/data-api'
import { Dialog } from '@sushiswap/ui'
import { act, type PropsWithChildren } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { useWrapNative } from 'src/lib/wagmi/hooks/wnative/use-wrap-native'
import type { Amount } from 'sushi'
import { EvmChainId, type EvmCurrency, EvmNative } from 'sushi/evm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SteerPositionAdd } from './steer-position-add'
import { SteerPositionAddProvider } from './steer-position-add-provider'

const { depositReview, wrap, wrapNative } = vi.hoisted(() => ({
  depositReview: vi.fn<(onConfirmed?: () => void) => void>(),
  wrap: vi.fn(),
  wrapNative: vi.fn<(params: Parameters<typeof useWrapNative>[0]) => unknown>(),
}))

function Passthrough({ children }: PropsWithChildren) {
  return children
}

let hasSufficientBalance: boolean

vi.mock('@sushiswap/hooks', () => ({ useIsMounted: () => true }))
vi.mock('src/lib/wallet/hooks/use-connection', () => ({
  useConnection: () => ({
    address: '0x0000000000000000000000000000000000000001',
    chainId: EvmChainId.BASE,
  }),
}))
vi.mock('src/lib/steer/hooks/use-steer-vault-reserves', () => ({
  useSteerVaultReserves: () => ({
    data: { reserve0: 10n ** 18n, reserve1: 2_000_000_000n },
    isLoading: false,
  }),
}))
vi.mock('src/lib/wagmi/hooks/wnative/use-wrap-native', () => ({
  useWrapNative: wrapNative,
}))
vi.mock('src/lib/wagmi/components/web3-input', () => ({
  Web3Input: {
    Currency: ({
      id,
      currency,
      value,
      onChange,
      disabled,
    }: {
      id: string
      currency?: EvmCurrency
      value: string
      onChange: (value: string) => void
      disabled?: boolean
    }) => (
      <input
        id={id}
        aria-label={currency?.symbol}
        value={value}
        disabled={disabled}
        onInput={(event) => onChange(event.currentTarget.value)}
      />
    ),
  },
}))
vi.mock('src/lib/wagmi/systems/checker/amounts', () => ({
  Amounts: ({
    amounts,
    children,
  }: PropsWithChildren<{ amounts: (Amount<EvmCurrency> | undefined)[] }>) =>
    hasSufficientBalance &&
    amounts.every((amount) => amount && amount.amount > 0n)
      ? children
      : null,
}))
vi.mock('src/lib/wagmi/systems/checker/approve-erc20', () => ({
  ApproveERC20: ({
    amount,
    children,
  }: PropsWithChildren<{ amount?: Amount<EvmCurrency> }>) => (
    <div data-approval={amount?.currency.symbol}>{children}</div>
  ),
}))
vi.mock('src/lib/wagmi/systems/checker/connect', () => ({
  Connect: Passthrough,
}))
vi.mock('src/lib/wagmi/systems/checker/guard', () => ({ Guard: Passthrough }))
vi.mock('src/lib/wagmi/systems/checker/network', () => ({
  Network: Passthrough,
}))
vi.mock('src/lib/wagmi/systems/checker/provider', () => ({
  CheckerProvider: Passthrough,
}))
vi.mock('src/lib/wagmi/systems/checker/stock-token-region', () => ({
  StockTokenRegion: Passthrough,
}))
vi.mock('src/lib/wagmi/systems/checker/success', () => ({
  Success: Passthrough,
}))
vi.mock('./steer-position-add-review-modal', () => ({
  SteerPositionAddReviewModal: ({
    children,
    onConfirmed,
  }: PropsWithChildren<{ onConfirmed?: () => void }>) => {
    depositReview(onConfirmed)
    return <Dialog>{children}</Dialog>
  },
}))

const chainId = EvmChainId.BASE
const wrapped = EvmNative.fromChainId(chainId).wrap()
const usdcAddress = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913'
const vaultAddress = '0xe51c514fefcfeb28cc78a83b0ba954baa2c38a12'
const vault: VaultV1 = {
  id: `${chainId}:${vaultAddress}`,
  address: vaultAddress,
  poolAddress: '0x0000000000000000000000000000000000000003',
  chainId,
  token0: {
    id: `${chainId}:${wrapped.address}`,
    address: wrapped.address,
    chainId,
    name: 'Wrapped Ether',
    symbol: 'WETH',
    decimals: 18,
  },
  token1: {
    id: `${chainId}:${usdcAddress}`,
    address: usdcAddress,
    chainId,
    name: 'USD Coin',
    symbol: 'USDC',
    decimals: 6,
  },
  strategy: 'Liquid Arc Strategy',
  description: '',
  payloadHash: '0x',
  feeTier: 0,
  performanceFee: 0,
  adjustmentFrequency: 0,
  lastAdjustmentTimestamp: 0,
  lowerTick: 0,
  upperTick: 0,
  apr: 0,
  apr1d: 0,
  apr1w: 0,
  reserve0: 0n,
  reserve0USD: 0,
  reserve1: 0n,
  reserve1USD: 0,
  reserveUSD: 0,
  fees0: 0n,
  fees0USD: 0,
  fees1: 0n,
  fees1USD: 0,
  feesUSD: 0,
  feeApr1d: 0,
  feeAndIncentiveApr1d: 0,
  stakedApr1d: 0,
  stakedAndIncentiveApr1d: 0,
  incentiveApr: 0,
  wasIncentivized: false,
  isIncentivized: false,
  isEnabled: true,
  wasEnabled: true,
  isDeprecated: false,
}

describe('Steer vault deposit funding', () => {
  let container: HTMLDivElement
  let root: Root

  function render(
    depositVault: VaultV1 = vault,
    allowNative?: boolean,
    onConfirmed?: () => void,
  ): void {
    act(() => {
      root.render(
        <SteerPositionAddProvider>
          <SteerPositionAdd
            vault={depositVault}
            allowNative={allowNative}
            onConfirmed={onConfirmed}
          />
        </SteerPositionAddProvider>,
      )
    })
  }

  function getInput(symbol: string): HTMLInputElement {
    const input = container.querySelector<HTMLInputElement>(
      `input[aria-label="${symbol}"]`,
    )
    if (!input) throw new Error(`Missing ${symbol} deposit input`)
    return input
  }

  function getButton(label: string): HTMLButtonElement {
    const button = Array.from(container.querySelectorAll('button')).find(
      (candidate) => candidate.textContent === label,
    )
    if (!button) throw new Error(`Missing ${label} button`)
    return button
  }

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    hasSufficientBalance = true
    depositReview.mockClear()
    wrap.mockReset()
    wrapNative.mockReset()
    wrapNative.mockReturnValue({ write: wrap, isPending: false })
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  it('offers the toggle only when enabled and a vault asset is Base WETH', () => {
    const toggle = () => container.querySelector('[role="switch"]')

    render()
    expect(toggle()).toBeNull()

    const otherAddress = '0x0000000000000000000000000000000000000004'
    render(
      {
        ...vault,
        token0: {
          ...vault.token0,
          id: `${chainId}:${otherAddress}`,
          address: otherAddress,
        },
      },
      true,
    )
    expect(toggle()).toBeNull()

    render({ ...vault, token0: vault.token1, token1: vault.token0 }, true)
    expect(toggle()?.getAttribute('aria-checked')).toBe('false')
  })

  it('wraps native ETH before returning to the same WETH and USDC amounts', () => {
    const onConfirmed = vi.fn()
    render(vault, true, onConfirmed)
    const wethInput = getInput('WETH')
    act(() => {
      wethInput.value = '0.125'
      wethInput.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(getInput('USDC').value).toBe('250')
    expect(getButton('Preview')).toBeDefined()

    const toggle = container.querySelector<HTMLButtonElement>('[role="switch"]')
    act(() => toggle?.click())
    expect(getInput('ETH').value).toBe('0.125')
    expect(getInput('USDC').value).toBe('250')
    expect(container.querySelector('[data-approval]')).toBeNull()
    expect(wrapNative.mock.lastCall?.[0].amount).toMatchObject({
      amount: 125_000_000_000_000_000n,
      currency: { chainId, type: 'native' },
    })

    act(() => getButton('Wrap ETH').click())
    expect(wrap).toHaveBeenCalledOnce()

    hasSufficientBalance = false
    wrapNative.mockReturnValue({ write: wrap, isPending: true })
    render(vault, true, onConfirmed)
    expect(getInput('ETH').disabled).toBe(true)
    expect(toggle?.disabled).toBe(true)
    expect(getButton('Wrapping ETH').disabled).toBe(true)
    expect(container.querySelector('[data-approval]')).toBeNull()

    hasSufficientBalance = true
    wrapNative.mockReturnValue({ write: wrap, isPending: false })
    act(() => wrapNative.mock.lastCall?.[0].onConfirmed?.())
    expect(onConfirmed).not.toHaveBeenCalled()
    expect(toggle?.getAttribute('aria-checked')).toBe('false')
    expect(getInput('WETH').value).toBe('0.125')
    expect(getInput('USDC').value).toBe('250')
    expect(wrapNative.mock.lastCall?.[0].amount).toBeUndefined()
    expect(container.querySelector('[data-approval="WETH"]')).not.toBeNull()
    expect(container.querySelector('[data-approval="USDC"]')).not.toBeNull()
    expect(getButton('Preview')).toBeDefined()

    act(() => depositReview.mock.lastCall?.[0]?.())
    expect(onConfirmed).toHaveBeenCalledOnce()
  })
})
