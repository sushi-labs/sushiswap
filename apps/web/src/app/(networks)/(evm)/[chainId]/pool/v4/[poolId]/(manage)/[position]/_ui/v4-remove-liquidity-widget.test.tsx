/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import {
  removeSushiSwapV4LiquidityCallParameters,
  SushiSwapV4Pool,
  SushiSwapV4Position,
} from 'src/lib/pool/v4/sdk'
import { Percent } from 'sushi'
import {
  type EvmAddress,
  EvmChainId,
  EvmNative,
  EvmToken,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_POSITION_MANAGER,
} from 'sushi/evm'
import type { Hash } from 'viem'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { V4RemoveLiquidityWidget } from './v4-remove-liquidity-widget'

const mocks = vi.hoisted(() => ({
  simulate: vi.fn(() => ({
    isSuccess: true,
    isFetching: false,
    isError: false,
  })),
  send: vi.fn(),
  receipt: vi.fn(),
  feesCollected: vi.fn(),
  chainId: 4663,
}))

vi.mock('src/lib/wallet/hooks/use-connection', () => ({
  useConnection: () => ({ address: owner, chain: { id: mocks.chainId } }),
}))
vi.mock('wagmi', () => ({
  usePublicClient: () => ({ waitForTransactionReceipt: mocks.receipt }),
  useCall: mocks.simulate,
  useSendTransaction: ({
    mutation,
  }: {
    mutation: {
      onSuccess(hash: Hash, request: { account: EvmAddress }): Promise<void>
      onSettled(): void
    }
  }) => ({
    isPending: false,
    mutate: (request: { account: EvmAddress }) => {
      mocks.send(request)
      void mutation.onSuccess('0x1234', request).finally(mutation.onSettled)
    },
  }),
}))
vi.mock('@sushiswap/notifications', () => ({
  createToast: ({ promise }: { promise: Promise<unknown> }) =>
    promise.catch(() => undefined),
  createErrorToast: vi.fn(),
}))
vi.mock('src/lib/pool/v4', () => ({
  onV4PositionFeesCollected: mocks.feesCollected,
}))
vi.mock('src/lib/wagmi/systems/checker', () => {
  const passthrough = ({ children }: React.PropsWithChildren) => children
  return {
    Checker: {
      StockTokenRegion: passthrough,
      Connect: passthrough,
      Network: passthrough,
      Guard: passthrough,
    },
  }
})
vi.mock('src/lib/hooks/use-slippage-tolerance', () => ({
  useSlippageTolerance: () => [slippage],
}))
vi.mock('src/lib/wagmi/hooks/utils/hooks/use-transaction-deadline', () => ({
  useTransactionDeadline: () => ({ data: deadline }),
}))
vi.mock('~evm/_common/ui/balance-provider/use-refetch-balances', () => ({
  useRefetchBalances: () => ({ refetchChain: vi.fn() }),
}))

const chainId = EvmChainId.ROBINHOOD
const owner = '0x0000000000000000000000000000000000000001'
const differentOwner = '0x0000000000000000000000000000000000000002'
const tokenId = 10608n
const deadline = 1000n
const slippage = new Percent({ numerator: 50, denominator: 10_000 })
const pool = new SushiSwapV4Pool({
  currencyA: EvmNative.fromChainId(chainId),
  currencyB: new EvmToken({
    chainId,
    address: '0x0000000000000000000000000000000000000003',
    name: 'Quote token',
    symbol: 'QUOTE',
    decimals: 18,
  }),
  poolManager: SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
  fee: 500,
  tickSpacing: 10,
  sqrtRatioX96: 2n ** 96n,
  tickCurrent: 0,
  liquidity: 1_000_000n,
})
const position = new SushiSwapV4Position({
  pool,
  tickLower: -100,
  tickUpper: 100,
  liquidity: 1_000_000n,
})
const queryClient = new QueryClient()
const onRemoved = vi.fn()
const onPendingChange = vi.fn()
let container: HTMLDivElement
let root: Root

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

function render(
  positionOwner: EvmAddress = owner,
  isPoolUnavailable = false,
): void {
  act(() => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <V4RemoveLiquidityWidget
          chainId={chainId}
          tokenId={tokenId}
          owner={positionOwner}
          position={position}
          isPoolUnavailable={isPoolUnavailable}
          onRemoved={onRemoved}
          onPendingChange={onPendingChange}
        />
      </QueryClientProvider>,
    )
  })
}

function button(id: string): HTMLButtonElement {
  const button = container.querySelector<HTMLButtonElement>(
    `[testdata-id="${id}-button"]`,
  )
  if (!button) throw new Error(`Missing ${id} button`)
  return button
}

function selectPercentage(percentage: 'max' | '25'): void {
  act(() => button(`liquidity-${percentage}`).click())
}

function settlePercentage(): void {
  act(() => {
    vi.advanceTimersByTime(300)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
    },
  )
  mocks.chainId = chainId
  mocks.simulate.mockReturnValue({
    isSuccess: true,
    isFetching: false,
    isError: false,
  })
  container = document.createElement('div')
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  queryClient.clear()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it.each(['success', 'reverted'] as const)(
  'sends the simulated V4 removal and updates only after successful receipt (%s)',
  async (status) => {
    const receipt = Promise.withResolvers<{
      status: typeof status
      transactionHash: Hash
    }>()
    mocks.receipt.mockReturnValue(receipt.promise)
    render()
    selectPercentage('25')
    settlePercentage()
    act(() => button('confirm-remove-liquidity').click())
    act(() => button('confirm-remove-liquidity').click())

    const call = removeSushiSwapV4LiquidityCallParameters({
      position,
      tokenId,
      liquidityPercentage: new Percent({ numerator: 25, denominator: 100 }),
      slippageTolerance: slippage,
      deadline,
    })
    expect(mocks.send).toHaveBeenCalledWith({
      account: owner,
      chainId,
      data: call.calldata,
      to: SUSHISWAP_V4_CL_POSITION_MANAGER[chainId],
      value: call.value,
    })
    expect(mocks.send).toHaveBeenCalledOnce()
    expect(onPendingChange).toHaveBeenCalledExactlyOnceWith(true)
    expect(mocks.feesCollected).not.toHaveBeenCalled()
    expect(onRemoved).not.toHaveBeenCalled()

    await act(async () => {
      receipt.resolve({ status, transactionHash: '0x1234' })
    })
    expect(mocks.feesCollected).toHaveBeenCalledTimes(
      status === 'success' ? 1 : 0,
    )
    expect(onRemoved).toHaveBeenCalledTimes(status === 'success' ? 1 : 0)
    expect(onPendingChange).toHaveBeenLastCalledWith(false)
  },
)

it('blocks removal when the percentage changes, the chain is wrong, or the wallet is not the owner', () => {
  render()
  selectPercentage('max')
  settlePercentage()
  const confirm = button('confirm-remove-liquidity')
  expect(confirm.disabled).toBe(false)

  selectPercentage('25')
  expect(confirm.disabled).toBe(true)
  act(() => confirm.click())

  mocks.chainId = EvmChainId.ETHEREUM
  settlePercentage()
  expect(confirm.disabled).toBe(true)
  act(() => confirm.click())

  mocks.chainId = chainId
  render(differentOwner)
  expect(confirm.disabled).toBe(true)
  act(() => confirm.click())

  expect(mocks.send).not.toHaveBeenCalled()
})

it('blocks a reviewed withdrawal while the pool read is unavailable', () => {
  render()
  selectPercentage('25')
  settlePercentage()
  const confirm = button('confirm-remove-liquidity')
  expect(confirm.disabled).toBe(false)

  render(owner, true)
  expect(confirm.disabled).toBe(true)
  expect(mocks.simulate).toHaveBeenLastCalledWith(
    expect.objectContaining({ query: { enabled: false } }),
  )
  act(() => confirm.click())
  expect(mocks.send).not.toHaveBeenCalled()

  render()
  expect(confirm.disabled).toBe(false)
})
