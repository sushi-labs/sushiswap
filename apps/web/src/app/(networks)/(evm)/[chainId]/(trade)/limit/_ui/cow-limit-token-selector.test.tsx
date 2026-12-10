/** @vitest-environment jsdom */

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import {
  COW_LIMIT_CHAIN_IDS,
  type CowLimitChainId,
} from 'src/lib/swap/cow/chains'
import type { TokenSelector } from 'src/lib/wagmi/components/token-selector/token-selector'
import { EvmChainId, EvmNative, USDC, WNATIVE } from 'sushi/evm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CowLimitTokenSelector } from './cow-limit-token-selector'

type SelectorProps = Parameters<typeof TokenSelector<CowLimitChainId>>[0]

const mocks = vi.hoisted(() => ({
  render: vi.fn<(props: SelectorProps) => void>(),
  push: vi.fn<(href: string, options: { scroll: boolean }) => void>(),
  setToken0: vi.fn(),
  setToken1: vi.fn(),
}))

const ethereum = EvmChainId.ETHEREUM
const base = EvmChainId.BASE
const nativeEth = EvmNative.fromChainId(ethereum)
const nativeBase = EvmNative.fromChainId(base)

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
}))
vi.mock('../../swap/_ui/derivedstate-simple-swap-provider', () => ({
  useDerivedStateSimpleSwap: () => ({
    state: { chainId: ethereum, token0: nativeEth, token1: USDC[ethereum] },
    mutate: { setToken0: mocks.setToken0, setToken1: mocks.setToken1 },
  }),
}))
vi.mock('src/lib/wagmi/components/token-selector/token-selector', () => ({
  TokenSelector: (props: SelectorProps) => {
    mocks.render(props)
    return props.children
  },
}))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let root: Root

beforeEach(() => {
  vi.clearAllMocks()
  window.history.replaceState(
    null,
    '',
    `/ethereum/limit?token0=NATIVE&token1=${USDC[ethereum].address}&swapAmount=2`,
  )
  root = createRoot(document.createElement('div'))
})

afterEach(() => act(() => root.unmount()))

function openSelector(side: 'INPUT' | 'OUTPUT'): void {
  act(() =>
    root.render(
      <CowLimitTokenSelector side={side}>
        <button type="button">Open selector</button>
      </CowLimitTokenSelector>,
    ),
  )
  act(() => selector().onOpenChange?.(true))
}

function selector(): SelectorProps {
  const props = mocks.render.mock.lastCall?.[0]
  if (!props) throw new Error('Token selector was not rendered')
  return props
}

it('browses only CoW networks and returns to the current network when reopened', () => {
  openSelector('OUTPUT')
  expect(selector()).toMatchObject({
    chainId: ethereum,
    networks: COW_LIMIT_CHAIN_IDS,
    networkSelectorLayout: 'bar',
    selectedNetwork: ethereum,
    selected: USDC[ethereum],
  })

  act(() => selector().onNetworkSelect?.(base))
  expect(selector()).toMatchObject({
    chainId: base,
    selectedNetwork: base,
    selected: undefined,
  })
  act(() => selector().onSelect?.(USDC[ethereum]))
  expect(mocks.push).not.toHaveBeenCalled()
  expect(mocks.setToken0).not.toHaveBeenCalled()
  expect(mocks.setToken1).not.toHaveBeenCalled()

  act(() => selector().onOpenChange?.(false))
  act(() => selector().onOpenChange?.(true))
  expect(selector()).toMatchObject({
    chainId: ethereum,
    selectedNetwork: ethereum,
    selected: USDC[ethereum],
  })
})

it.each([
  ['INPUT', 'setToken0'],
  ['OUTPUT', 'setToken1'],
] as const)(
  'uses the current order when selecting a same-chain %s token',
  (side, setter) => {
    openSelector(side)
    act(() => selector().onSelect?.(WNATIVE[ethereum]))
    expect(mocks[setter]).toHaveBeenCalledWith(WNATIVE[ethereum])
    expect(mocks.push).not.toHaveBeenCalled()
  },
)

it.each([
  ['INPUT', WNATIVE[base], { token0: WNATIVE[base].address }],
  ['OUTPUT', USDC[base], { token1: USDC[base].address }],
  ['INPUT', USDC[base], { token0: USDC[base].address, token1: 'NATIVE' }],
  ['OUTPUT', nativeBase, { token0: USDC[base].address, token1: 'NATIVE' }],
] as const)(
  'opens the destination limit order when a %s token is selected',
  (side, token, params) => {
    openSelector(side)
    act(() => selector().onNetworkSelect?.(base))
    act(() => selector().onSelect?.(token))

    expect(mocks.push).toHaveBeenCalledOnce()
    const navigation = mocks.push.mock.lastCall
    if (!navigation) throw new Error('No limit order navigation')
    const [href, options] = navigation
    const destination = new URL(href, window.location.origin)
    expect(destination.pathname).toBe('/base/limit')
    expect(Object.fromEntries(destination.searchParams)).toEqual(params)
    expect(options).toEqual({ scroll: false })
    expect(mocks.setToken0).not.toHaveBeenCalled()
    expect(mocks.setToken1).not.toHaveBeenCalled()
  },
)
