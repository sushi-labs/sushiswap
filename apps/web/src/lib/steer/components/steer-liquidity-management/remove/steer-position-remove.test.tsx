/** @vitest-environment jsdom */

import type { VaultV1 } from '@sushiswap/graph-client/data-api'
import {
  QueryClient,
  QueryClientProvider,
  type UseMutationOptions,
} from '@tanstack/react-query'
import { act, type PropsWithChildren } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Percent } from 'sushi'
import { EvmChainId } from 'sushi/evm'
import type { Hash, TransactionReceipt } from 'viem'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SteerPositionRemove } from './steer-position-remove'

type WithdrawalReceipt = Pick<TransactionReceipt, 'status' | 'transactionHash'>

const mocks = vi.hoisted(() => ({
  submit: vi.fn<(request: unknown) => Promise<Hash>>(),
  waitForReceipt:
    vi.fn<(request: { hash: Hash }) => Promise<WithdrawalReceipt>>(),
  refetchChain: vi.fn(),
  refetchPosition: vi.fn<() => Promise<void>>(),
}))

function Passthrough({ children }: PropsWithChildren) {
  return children
}

vi.mock('src/lib/wallet/hooks/use-connection', () => ({
  useConnection: () => ({ address: account, chain: { id: chainId } }),
}))
vi.mock('wagmi', async () => {
  const { useMutation } = await import('@tanstack/react-query')
  return {
    usePublicClient: () => ({
      waitForTransactionReceipt: mocks.waitForReceipt,
    }),
    useSimulateContract: (request: unknown) => ({ data: { request } }),
    useWriteContract: ({
      mutation,
    }: {
      mutation: UseMutationOptions<Hash, Error, unknown>
    }) => useMutation({ ...mutation, mutationFn: mocks.submit }),
  }
})
vi.mock('@sushiswap/notifications', () => ({
  createErrorToast: vi.fn(),
  createToast: ({ promise }: { promise: Promise<unknown> }) =>
    promise.catch(() => undefined),
}))
vi.mock('@sushiswap/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sushiswap/ui')>()),
  Slider: () => null,
  SettingsOverlay: Passthrough,
}))
vi.mock('src/lib/hooks/use-slippage-tolerance', () => ({
  useSlippageTolerance: () => [new Percent({ numerator: 1, denominator: 100 })],
}))
vi.mock('src/lib/steer/hooks', () => ({
  useSteerAccountPosition: () => ({
    data: {
      token0Balance: 100n,
      token1Balance: 200n,
      steerTokenBalance: 50n,
    },
    isLoading: false,
    refetch: mocks.refetchPosition,
  }),
}))
vi.mock('src/lib/wagmi/systems/checker/connect', () => ({
  Connect: Passthrough,
}))
vi.mock('src/lib/wagmi/systems/checker/network', () => ({
  Network: Passthrough,
}))
vi.mock('src/lib/wagmi/systems/checker/stock-token-region', () => ({
  StockTokenRegion: Passthrough,
}))
vi.mock('~evm/_common/ui/balance-provider/use-refetch-balances', () => ({
  useRefetchBalances: () => ({ refetchChain: mocks.refetchChain }),
}))

const chainId = EvmChainId.BASE
const account = '0x0000000000000000000000000000000000000001'
const vaultAddress = '0x0000000000000000000000000000000000000002'
const token0Address = '0x0000000000000000000000000000000000000004'
const token1Address = '0x0000000000000000000000000000000000000005'
const hash = '0xabc'
const vault: VaultV1 = {
  id: `${chainId}:${vaultAddress}`,
  address: vaultAddress,
  poolAddress: '0x0000000000000000000000000000000000000003',
  chainId,
  token0: {
    id: `${chainId}:${token0Address}`,
    address: token0Address,
    chainId,
    name: 'Test Token 0',
    symbol: 'TK0',
    decimals: 18,
  },
  token1: {
    id: `${chainId}:${token1Address}`,
    address: token1Address,
    chainId,
    name: 'Test Token 1',
    symbol: 'TK1',
    decimals: 18,
  },
  strategy: 'Test Strategy',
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

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

describe('SteerPositionRemove confirmation', () => {
  let container: HTMLDivElement
  let root: Root
  let queryClient: QueryClient
  const onConfirmed = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
    vi.useFakeTimers()
    mocks.submit.mockResolvedValue(hash)
    mocks.refetchPosition.mockResolvedValue(undefined)
    container = document.createElement('div')
    root = createRoot(container)
    queryClient = new QueryClient({
      defaultOptions: { mutations: { gcTime: 0 } },
    })
  })

  afterEach(() => {
    act(() => root.unmount())
    queryClient.clear()
    vi.useRealTimers()
  })

  function button(id: string): HTMLButtonElement {
    const element = container.querySelector<HTMLButtonElement>(
      `[testdata-id="${id}-button"]`,
    )
    if (!element) throw new Error(`Missing ${id} button`)
    return element
  }

  async function submitWithdrawal(): Promise<
    PromiseWithResolvers<WithdrawalReceipt>
  > {
    const receipt = Promise.withResolvers<WithdrawalReceipt>()
    mocks.waitForReceipt.mockReturnValue(receipt.promise)
    act(() => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <SteerPositionRemove vault={vault} onConfirmed={onConfirmed} />
        </QueryClientProvider>,
      )
    })
    act(() => button('liquidity-max').click())
    act(() => vi.advanceTimersByTime(300))
    await act(async () => button('remove-or-add-steer-liquidity').click())
    expect(mocks.waitForReceipt).toHaveBeenCalledWith(
      expect.objectContaining({ hash }),
    )
    return receipt
  }

  it.each(['success', 'reverted'] as const)(
    'waits for the receipt before confirming the removal with status %s',
    async (status) => {
      const receipt = await submitWithdrawal()
      expect(onConfirmed).not.toHaveBeenCalled()
      expect(mocks.refetchPosition).not.toHaveBeenCalled()
      expect(mocks.refetchChain).not.toHaveBeenCalled()

      await act(async () => receipt.resolve({ status, transactionHash: hash }))

      expect(onConfirmed).toHaveBeenCalledTimes(status === 'success' ? 1 : 0)
      expect(mocks.refetchPosition).toHaveBeenCalledTimes(
        status === 'success' ? 1 : 0,
      )
      expect(mocks.refetchChain).toHaveBeenCalledTimes(
        status === 'success' ? 1 : 0,
      )
    },
  )

  it('does not close a dialog after its withdrawal form was dismissed', async () => {
    const receipt = await submitWithdrawal()
    act(() => root.render(null))

    await act(async () =>
      receipt.resolve({ status: 'success', transactionHash: hash }),
    )

    expect(onConfirmed).not.toHaveBeenCalled()
    expect(mocks.refetchPosition).toHaveBeenCalledOnce()
    expect(mocks.refetchChain).toHaveBeenCalledOnce()
  })
})
