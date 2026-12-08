/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import {
  delegate,
  makeExecutionSteps,
  makeExecutionTrade,
  metadata,
  sender,
} from 'src/lib/swap/value-transfer/execution-test-fixtures'
import type { ValueTransferUserStep } from 'src/lib/swap/value-transfer/schemas'
import { encodeFunctionData, erc20Abi, type Hex } from 'viem'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLayerZeroApprove } from './use-layerzero-approve'

const mocks = vi.hoisted(() => ({
  estimate: vi.fn(),
  send: vi.fn(),
  wait: vi.fn(),
}))

vi.mock('@wagmi/core', () => ({
  getPublicClient: () => ({
    estimateGas: mocks.estimate,
    waitForTransactionReceipt: mocks.wait,
  }),
}))
vi.mock('wagmi', () => ({
  useConfig: () => ({}),
  useSendTransaction: () => ({ sendTransactionAsync: mocks.send }),
}))
vi.mock('src/lib/wallet/hooks/use-account', () => ({
  useAccount: () => '0xFF64C2d5e23e9c48e8b42a23dc70055EEC9ea098',
}))
vi.mock(
  'src/app/(networks)/(non-evm)/stellar/_common/lib/soroban/client',
  () => ({ SorobanClient: {} }),
)

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const txHash: Hex = `0x${'1'.repeat(64)}`

describe('LayerZero approvals before review', () => {
  let client: QueryClient
  let root: Root
  let approve: ReturnType<typeof useLayerZeroApprove>
  let steps: ValueTransferUserStep[]
  const fetchMock = vi.fn<typeof fetch>()

  function TestComponent() {
    approve = useLayerZeroApprove()
    return null
  }

  beforeEach(() => {
    vi.resetAllMocks()
    steps = makeExecutionSteps()
    mocks.estimate.mockResolvedValue(40_000n)
    mocks.send.mockResolvedValue(txHash)
    mocks.wait.mockResolvedValue({ status: 'success' })
    fetchMock.mockImplementation(async (url) =>
      String(url).endsWith('/metadata')
        ? Response.json(metadata)
        : Response.json({ userSteps: steps }),
    )
    vi.stubGlobal('fetch', fetchMock)
    client = new QueryClient()
    root = createRoot(document.createElement('div'))
    act(() => {
      root.render(
        <QueryClientProvider client={client}>
          <TestComponent />
        </QueryClientProvider>,
      )
    })
  })

  afterEach(() => {
    act(() => root.unmount())
    client.clear()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('builds a selected quote on demand and skips an absent approval', async () => {
    expect(fetchMock).not.toHaveBeenCalled()
    const quote = makeExecutionTrade()
    steps = steps.slice(1)
    await act(async () => {
      await expect(
        approve.mutateAsync({ quote, isCurrentQuote: () => true }),
      ).resolves.toBe(false)
    })
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      '/api/cross-chain/value-transfer/build-user-steps',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ quoteId: quote.quote.id }),
      }),
    )
    expect(mocks.send).not.toHaveBeenCalled()
  })

  it('uses the exact reset and approval calldata and waits for both receipts', async () => {
    const quote = makeExecutionTrade()
    const approval = steps[0]
    if (approval?.type !== 'TRANSACTION' || approval.chainType !== 'EVM')
      throw new Error('Expected an EVM approval in the fixture')
    const reset = encodeFunctionData({
      abi: erc20Abi,
      functionName: 'approve',
      args: [delegate, 0n],
    })
    const { encoded } = approval.transaction
    steps.unshift({
      ...approval,
      transaction: { encoded: { ...encoded, data: reset } },
    })
    const resetReceipt = Promise.withResolvers<{ status: 'success' }>()
    const approvalReceipt = Promise.withResolvers<{ status: 'success' }>()
    mocks.wait
      .mockReturnValueOnce(resetReceipt.promise)
      .mockReturnValueOnce(approvalReceipt.promise)

    await act(async () => {
      const finished = vi.fn()
      const pending = approve
        .mutateAsync({ quote, isCurrentQuote: () => true })
        .then(finished)
      await vi.waitFor(() => expect(mocks.wait).toHaveBeenCalledOnce())
      expect(mocks.send).toHaveBeenCalledExactlyOnceWith({
        account: sender,
        chainId: quote.fromChainId,
        to: encoded.to,
        value: 0n,
        data: reset,
        gas: 40_000n,
      })
      resetReceipt.resolve({ status: 'success' })
      await vi.waitFor(() => expect(mocks.wait).toHaveBeenCalledTimes(2))
      expect(mocks.send).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          to: encoded.to,
          data: encoded.data,
          value: 0n,
        }),
      )
      expect(finished).not.toHaveBeenCalled()
      approvalReceipt.resolve({ status: 'success' })
      await pending
      expect(finished).toHaveBeenCalledExactlyOnceWith(true)
    })
    expect(mocks.send).toHaveBeenCalledTimes(2)
  })

  it('stops when the selected input changes during gas estimation', async () => {
    const isCurrentQuote = vi.fn().mockReturnValue(true)
    mocks.estimate.mockImplementationOnce(async () => {
      isCurrentQuote.mockReturnValue(false)
      return 40_000n
    })

    await act(async () => {
      await expect(
        approve.mutateAsync({ quote: makeExecutionTrade(), isCurrentQuote }),
      ).rejects.toThrow('Swap inputs changed')
    })
    expect(mocks.send).not.toHaveBeenCalled()
  })

  it('fails preparation if the approval transaction is replaced', async () => {
    mocks.wait.mockImplementationOnce(async ({ onReplaced }) => {
      onReplaced({ reason: 'replaced' })
      return { status: 'success' }
    })
    await act(async () => {
      await expect(
        approve.mutateAsync({
          quote: makeExecutionTrade(),
          isCurrentQuote: () => true,
        }),
      ).rejects.toThrow('The token approval changed')
    })
    expect(mocks.send).toHaveBeenCalledOnce()
  })

  it('fails preparation if the quote expires by the approval receipt', async () => {
    const now = vi.spyOn(Date, 'now')
    const expiresAt = Date.now() + 60_000
    const quote = makeExecutionTrade()
    quote.quote.expiresAt = String(expiresAt)
    mocks.wait.mockImplementationOnce(async () => {
      now.mockReturnValue(expiresAt)
      return { status: 'success' }
    })

    await act(async () => {
      await expect(
        approve.mutateAsync({ quote, isCurrentQuote: () => true }),
      ).rejects.toThrow('The transfer quote expired')
    })
    expect(mocks.send).toHaveBeenCalledOnce()
  })
})
