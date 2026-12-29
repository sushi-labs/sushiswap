/** @vitest-environment jsdom */

import {
  QueryClient,
  QueryClientProvider,
  type UseMutationOptions,
} from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Amount } from 'sushi'
import { EvmChainId, type EvmCurrency, EvmNative } from 'sushi/evm'
import type { Address, Hash } from 'viem'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useWrapNative } from './use-wrap-native'

interface WrapRequest {
  address: Address
  chainId: EvmChainId
  value: bigint
}

interface WrapReceipt {
  status: 'success' | 'reverted'
  transactionHash: Hash
}

const mocks = vi.hoisted(() => ({
  address: '0x0000000000000000000000000000000000000001' as Address,
  submit: vi.fn<(request: WrapRequest) => Promise<Hash>>(),
  waitOnBase: vi.fn<() => Promise<WrapReceipt>>(),
  waitOnEthereum: vi.fn<() => Promise<WrapReceipt>>(),
  refetchChain: vi.fn(),
  createToast: vi.fn(),
  loggerError: vi.fn(),
}))

vi.mock('src/lib/wallet/hooks/use-account', () => ({
  useAccount: () => mocks.address,
}))
vi.mock('wagmi', async () => {
  const { useMutation } = await import('@tanstack/react-query')

  return {
    usePublicClient: ({ chainId }: { chainId: EvmChainId }) => ({
      waitForTransactionReceipt:
        chainId === EvmChainId.BASE ? mocks.waitOnBase : mocks.waitOnEthereum,
    }),
    useSimulateContract: ({ address, chainId, value }: WrapRequest) => ({
      data: { request: { address, chainId, value } },
    }),
    useWriteContract: ({
      mutation,
    }: {
      mutation: UseMutationOptions<Hash, Error, WrapRequest, unknown>
    }) => useMutation({ ...mutation, mutationFn: mocks.submit }),
  }
})

vi.mock('@sushiswap/notifications', () => ({
  createErrorToast: vi.fn(),
  createToast: mocks.createToast,
}))
vi.mock('@sushiswap/telemetry', () => ({
  InterfaceEventName: { WRAP_TOKEN_TXN_SUBMITTED: 'Wrap token submitted' },
  sendAnalyticsEvent: vi.fn(),
}))
vi.mock('src/lib/logger', () => ({ logger: { error: mocks.loggerError } }))
vi.mock('~evm/_common/ui/balance-provider/use-refetch-balances', () => ({
  useRefetchBalances: () => ({ refetchChain: mocks.refetchChain }),
}))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const initialAccount = '0x0000000000000000000000000000000000000001'
const hash = '0xabc'
const baseEth = Amount.fromHuman(EvmNative.fromChainId(EvmChainId.BASE), '1')

function WrapButton({
  amount,
  onConfirmed,
}: {
  amount: Amount<EvmCurrency>
  onConfirmed: () => void
}) {
  const { write } = useWrapNative({ amount, onConfirmed })
  return (
    <button type="button" onClick={write}>
      Wrap
    </button>
  )
}

describe('useWrapNative', () => {
  let container: HTMLDivElement
  let root: Root
  let queryClient: QueryClient

  beforeEach(() => {
    vi.resetAllMocks()
    mocks.address = initialAccount
    queryClient = new QueryClient({
      defaultOptions: { mutations: { gcTime: 0 } },
    })
    container = document.createElement('div')
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    queryClient.clear()
  })

  function renderWrapButton(
    amount: Amount<EvmCurrency>,
    onConfirmed: () => void,
  ): void {
    act(() => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <WrapButton amount={amount} onConfirmed={onConfirmed} />
        </QueryClientProvider>,
      )
    })
  }

  it('confirms only after the original account and chain transaction succeeds', async () => {
    const submission = Promise.withResolvers<Hash>()
    const receipt = Promise.withResolvers<WrapReceipt>()
    mocks.submit.mockReturnValue(submission.promise)
    mocks.waitOnBase.mockReturnValue(receipt.promise)
    const onConfirmed = vi.fn()
    renderWrapButton(baseEth, onConfirmed)

    await act(async () => container.querySelector('button')?.click())
    expect(mocks.submit).toHaveBeenCalledWith(
      {
        address: baseEth.currency.wrap().address,
        chainId: EvmChainId.BASE,
        value: baseEth.amount,
      },
      expect.anything(),
    )

    mocks.address = '0x0000000000000000000000000000000000000002'
    const latestOnConfirmed = vi.fn()
    renderWrapButton(
      Amount.fromHuman(EvmNative.fromChainId(EvmChainId.ETHEREUM), '2'),
      latestOnConfirmed,
    )
    await act(async () => submission.resolve(hash))

    expect(mocks.waitOnBase).toHaveBeenCalledWith(
      expect.objectContaining({ hash }),
    )
    expect(mocks.waitOnEthereum).not.toHaveBeenCalled()
    expect(mocks.createToast).toHaveBeenCalledWith(
      expect.objectContaining({
        account: initialAccount,
        chainId: EvmChainId.BASE,
      }),
    )
    expect(mocks.refetchChain).not.toHaveBeenCalled()
    expect(onConfirmed).not.toHaveBeenCalled()

    await act(async () =>
      receipt.resolve({ status: 'success', transactionHash: hash }),
    )

    expect(mocks.refetchChain).toHaveBeenCalledExactlyOnceWith(EvmChainId.BASE)
    expect(onConfirmed).toHaveBeenCalledOnce()
    expect(latestOnConfirmed).not.toHaveBeenCalled()
  })

  it('does not advance the flow after a reverted wrap', async () => {
    mocks.submit.mockResolvedValue(hash)
    mocks.waitOnBase.mockResolvedValue({
      status: 'reverted',
      transactionHash: hash,
    })
    const onConfirmed = vi.fn()
    renderWrapButton(baseEth, onConfirmed)

    await act(async () => container.querySelector('button')?.click())

    expect(mocks.waitOnBase).toHaveBeenCalledOnce()
    expect(mocks.loggerError).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'TransactionReceiptRevertedError' }),
      expect.anything(),
    )
    expect(mocks.refetchChain).not.toHaveBeenCalled()
    expect(onConfirmed).not.toHaveBeenCalled()
  })
})
