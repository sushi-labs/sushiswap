/** @vitest-environment jsdom */

import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import {
  makeExecutionTrade,
  metadata,
  sender,
} from 'src/lib/swap/value-transfer/execution-test-fixtures'
import type { ValueTransferTrade } from 'src/lib/swap/value-transfer/trade'
import {
  DialogProvider,
  DialogType,
  type UseDialog,
  useDialog,
} from 'src/lib/transaction-dialog/dialog-provider'
import { Amount } from 'sushi'
import {
  encodeFunctionData,
  erc20Abi,
  type Hex,
  TransactionExecutionError,
  UserRejectedRequestError,
} from 'viem'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StepState } from '../../lifi/confirmation-dialog'
import { getLayerZeroExecutionStepStates } from '../execution-step-states'
import { useLayerZeroExecute } from './use-layerzero-execute'
import {
  type LayerZeroExecutionState,
  useLayerZeroExecutions,
} from './use-layerzero-executions'
import { valueTransferUserStepsQueryOptions } from './value-transfer-user-steps-query'

const mocks = vi.hoisted(() => ({
  useXswap: vi.fn(),
  useApproved: vi.fn(),
  send: vi.fn(),
  estimate: vi.fn(),
  fees: vi.fn(),
  allowance: vi.fn(),
  wait: vi.fn(),
  sign: vi.fn(),
  clear: vi.fn(),
  success: vi.fn(),
  failed: vi.fn(),
  info: vi.fn(),
  refetch: vi.fn(),
}))
vi.mock('../xswap-provider', () => ({ useLayerZeroXSwap: mocks.useXswap }))
vi.mock('src/lib/constants', () => ({
  APPROVE_TAG_XSWAP: 'xswap',
  TOAST_AUTOCLOSE_TIME: 5000,
}))
vi.mock('src/lib/wagmi/systems/checker/provider', () => ({
  useApproved: mocks.useApproved,
}))
vi.mock('src/lib/wagmi/transactions/get-robinhood-transaction-fees', () => ({
  getRobinhoodTransactionFees: mocks.fees,
}))
vi.mock('src/lib/wallet/hooks/use-account', () => ({
  useAccount: () => '0xFF64C2d5e23e9c48e8b42a23dc70055EEC9ea098',
}))
vi.mock('./use-is-layerzero-xswap-maintenance', () => ({
  useIsLayerZeroXSwapMaintenance: () => ({ data: false }),
}))
vi.mock(
  '../../../../../../_common/ui/balance-provider/use-refetch-balances',
  () => ({ useRefetchBalances: () => ({ refetchChain: mocks.refetch }) }),
)
vi.mock('wagmi', () => ({
  usePublicClient: () => ({
    estimateGas: mocks.estimate,
    readContract: mocks.allowance,
    waitForTransactionReceipt: mocks.wait,
  }),
  useSendTransaction: () => ({ sendTransactionAsync: mocks.send }),
  useSignTypedData: () => ({ signTypedDataAsync: mocks.sign }),
}))
vi.mock('@sushiswap/notifications', () => ({
  createSuccessToast: mocks.success,
  createFailedToast: mocks.failed,
  createInfoToast: mocks.info,
}))
vi.mock('src/lib/svm/hooks/use-svm-sign-transaction', () => ({
  useSvmSignTransaction: () => ({ signTransaction: vi.fn() }),
}))
vi.mock('src/lib/svm/rpc', () => ({ getSvmRpc: vi.fn() }))
vi.mock('src/lib/wallet/namespaces/stellar/config', () => ({
  getStellarWalletKit: vi.fn(),
}))
vi.mock(
  'src/app/(networks)/(non-evm)/stellar/_common/lib/soroban/client',
  () => ({ SorobanClient: {} }),
)
vi.mock(
  'src/app/(networks)/(non-evm)/stellar/_common/lib/soroban/transaction-helpers',
  () => ({ submitTransaction: vi.fn(), waitForTransaction: vi.fn() }),
)

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const txHash: Hex = `0x${'1'.repeat(64)}`
const fetchMock = vi.fn<typeof fetch>()

describe('Value Transfer sequential execution', () => {
  let root: Root
  let container: HTMLDivElement
  let client: QueryClient
  let executions: LayerZeroExecutionState
  let execute: ReturnType<typeof useLayerZeroExecute>
  let currentQuote: ValueTransferTrade
  let review: UseDialog<DialogType.Review>
  let confirmation: UseDialog<DialogType.Confirm>

  function Harness() {
    review = useDialog(DialogType.Review)
    confirmation = useDialog(DialogType.Confirm)
    executions = useLayerZeroExecutions()
    mocks.useXswap.mockReturnValue({
      state: {
        chainId0: currentQuote.fromChainId,
        chainId1: currentQuote.toChainId,
        swapAmount: new Amount(currentQuote.token0, currentQuote.amountIn),
        token0: currentQuote.token0,
        token1: currentQuote.token1,
      },
      mutate: { ...executions.mutate, clearSwapAmountIfUnchanged: mocks.clear },
    })
    execute = useLayerZeroExecute()
    return null
  }
  function render() {
    act(() =>
      root.render(
        <QueryClientProvider client={client}>
          <DialogProvider>
            <Harness />
          </DialogProvider>
        </QueryClientProvider>,
      ),
    )
  }
  beforeEach(() => {
    vi.resetAllMocks()
    currentQuote = makeExecutionTrade()
    mocks.useApproved.mockReturnValue({ approved: true })
    mocks.estimate.mockResolvedValue(100_000n)
    mocks.allowance.mockResolvedValue(currentQuote.amountIn)
    mocks.send.mockResolvedValue(txHash)
    mocks.wait.mockResolvedValue({ status: 'success', transactionHash: txHash })
    mocks.sign.mockResolvedValue('0x1234')
    fetchMock.mockImplementation(async (url) => {
      if (String(url).endsWith('/build-user-steps'))
        return Response.json({ userSteps: currentQuote.quote.userSteps })
      if (String(url).endsWith('/metadata')) return Response.json(metadata)
      if (String(url).endsWith('/submit-signature')) return Response.json({})
      return Response.json({ status: 'PENDING' })
    })
    vi.stubGlobal('fetch', fetchMock)
    notifyManager.setNotifyFunction((callback) => act(callback))
    client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    })
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
    render()
    act(() => review.setOpen(true))
  })
  afterEach(() => {
    act(() => root.unmount())
    client.clear()
    container.remove()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    notifyManager.setNotifyFunction((callback) => callback())
  })

  it('requires the existing checker before requesting execution', async () => {
    mocks.useApproved.mockReturnValue({ approved: false })
    render()
    await act(async () => {
      await expect(
        execute.mutateAsync({ id: 'first', quote: currentQuote }),
      ).rejects.toThrow('Complete the swap checks')
    })
    expect(executions.executions).toHaveLength(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rechecks pre-review approval and skips cached approval steps before sending the bridge', async () => {
    await act(async () => {
      await execute.mutateAsync({ id: 'first', quote: currentQuote })
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/cross-chain/value-transfer/build-user-steps',
      expect.objectContaining({
        body: JSON.stringify({ quoteId: currentQuote.quote.id }),
      }),
    )
    expect(mocks.send).toHaveBeenCalledTimes(1)
    expect(mocks.allowance.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.send.mock.invocationCallOrder[0],
    )
    expect(mocks.send).toHaveBeenLastCalledWith(
      expect.objectContaining({
        chainId: 8453,
        value: currentQuote.nativeFee,
        account: sender,
      }),
    )
    expect(executions.executions[0]).toMatchObject({
      txHash,
      sourceStatus: 'SUCCESS',
      submitted: true,
      quote: currentQuote,
    })
    expect(executions.isSubmitting).toBe(false)
    expect(review.open).toBe(false)
    expect(confirmation.open).toBe(true)
  })

  it('uses the built transaction when the quote embeds different calldata', async () => {
    const quotedSteps = structuredClone(currentQuote.quote.userSteps ?? [])
    const quotedBridge = quotedSteps[1]
    const builtBridge = currentQuote.quote.userSteps?.[1]
    if (
      quotedBridge?.type !== 'TRANSACTION' ||
      quotedBridge.chainType !== 'EVM' ||
      builtBridge?.type !== 'TRANSACTION' ||
      builtBridge.chainType !== 'EVM'
    )
      throw new Error('Expected EVM bridge fixture')
    quotedBridge.transaction.encoded.data = '0x1234'
    const quote = {
      ...currentQuote,
      quote: { ...currentQuote.quote, userSteps: quotedSteps },
    }
    client.setQueryData(
      valueTransferUserStepsQueryOptions(quote.quote.id).queryKey,
      currentQuote.quote.userSteps,
    )

    await act(async () => {
      await execute.mutateAsync({ id: 'first', quote })
    })

    const { to, data, value } = builtBridge.transaction.encoded
    expect(mocks.send).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ to, data, value: BigInt(value ?? '0') }),
    )
  })

  it('rejects a built transaction that changes the reviewed calldata', async () => {
    const reviewedSteps = structuredClone(currentQuote.quote.userSteps ?? [])
    const bridge = reviewedSteps[1]
    if (bridge?.type !== 'TRANSACTION' || bridge.chainType !== 'EVM')
      throw new Error('Expected EVM bridge fixture')
    bridge.transaction.encoded.data = '0x1234'
    client.setQueryData(
      valueTransferUserStepsQueryOptions(currentQuote.quote.id).queryKey,
      reviewedSteps,
    )

    await act(async () => {
      await expect(
        execute.mutateAsync({ id: 'first', quote: currentQuote }),
      ).rejects.toThrow('The transfer transaction changed.')
    })

    expect(mocks.send).not.toHaveBeenCalled()
  })

  it.each([false, true])(
    'shows source confirmation progress before the receipt and preserves dismissal: %s',
    async (dismiss) => {
      const walletRequest = Promise.withResolvers<Hex>()
      const receipt = Promise.withResolvers<{
        status: 'success'
        transactionHash: Hex
      }>()
      mocks.send.mockReturnValueOnce(walletRequest.promise)
      mocks.wait.mockReturnValueOnce(receipt.promise)

      await act(async () => {
        execute.mutate({ id: 'first', quote: currentQuote })
        await vi.waitFor(() => expect(mocks.send).toHaveBeenCalledOnce())
      })

      expect(review.open).toBe(true)
      expect(confirmation.open).toBe(false)
      expect(mocks.clear).not.toHaveBeenCalled()

      await act(async () => {
        walletRequest.resolve(txHash)
        await vi.waitFor(() => expect(mocks.wait).toHaveBeenCalledOnce())
      })

      expect(review.open).toBe(false)
      expect(confirmation.open).toBe(true)
      expect(executions.isSubmitting).toBe(true)
      expect(executions.executions[0]).toMatchObject({
        txHash,
        submitted: true,
        sourceStatus: 'PENDING',
      })
      expect(getLayerZeroExecutionStepStates(executions.executions[0])).toEqual(
        {
          source: StepState.Pending,
          bridge: StepState.NotStarted,
          dest: StepState.NotStarted,
        },
      )
      expect(mocks.clear).toHaveBeenCalledOnce()
      expect(mocks.success).not.toHaveBeenCalled()

      if (dismiss) act(() => confirmation.setOpen(false))

      await act(async () => {
        receipt.resolve({ status: 'success', transactionHash: txHash })
        await vi.waitFor(() => expect(mocks.success).toHaveBeenCalledOnce())
      })

      expect(executions.isSubmitting).toBe(false)
      expect(getLayerZeroExecutionStepStates(executions.executions[0])).toEqual(
        {
          source: StepState.Success,
          bridge: StepState.Pending,
          dest: StepState.NotStarted,
        },
      )
      expect(review.open).toBe(false)
      expect(confirmation.open).toBe(!dismiss)
    },
  )

  it('rejects malformed approval calldata before requesting a signature or transaction', async () => {
    const approval = currentQuote.quote.userSteps?.[0]
    if (approval?.type !== 'TRANSACTION' || approval.chainType !== 'EVM')
      throw new Error('Expected EVM approval fixture')
    approval.transaction.encoded.data = '0x095ea7b3'

    await act(async () => {
      await expect(
        execute.mutateAsync({ id: 'first', quote: currentQuote }),
      ).rejects.toThrow()
    })

    expect(mocks.allowance).not.toHaveBeenCalled()
    expect(mocks.sign).not.toHaveBeenCalled()
    expect(mocks.send).not.toHaveBeenCalled()
    expect(executions.executions[0]).toMatchObject({ sourceStatus: 'FAILED' })
    expect(executions.isSubmitting).toBe(false)
  })

  it('requires a new review if allowance is no longer sufficient', async () => {
    mocks.allowance.mockResolvedValue(currentQuote.amountIn - 1n)
    await act(async () => {
      await expect(
        execute.mutateAsync({ id: 'first', quote: currentQuote }),
      ).rejects.toThrow('Token approval is required. Review the swap again.')
    })
    expect(mocks.send).not.toHaveBeenCalled()
    expect(mocks.sign).not.toHaveBeenCalled()
    expect(executions.executions[0]).toMatchObject({ sourceStatus: 'FAILED' })
    expect(executions.executions[0]?.txHash).toBeUndefined()
  })

  it('skips an obsolete allowance reset as well as the satisfied approval', async () => {
    const steps = currentQuote.quote.userSteps ?? []
    const approval = steps[0]
    if (approval?.type !== 'TRANSACTION' || approval.chainType !== 'EVM')
      throw new Error('Expected EVM approval fixture')
    currentQuote.quote.userSteps = [
      {
        ...approval,
        transaction: {
          encoded: {
            ...approval.transaction.encoded,
            data: encodeFunctionData({
              abi: erc20Abi,
              functionName: 'approve',
              args: [metadata.base.deployments.transferDelegate.address, 0n],
            }),
          },
        },
      },
      ...steps,
    ]
    await act(async () => {
      await execute.mutateAsync({ id: 'first', quote: currentQuote })
    })
    expect(mocks.allowance).toHaveBeenCalledTimes(2)
    expect(mocks.send).toHaveBeenCalledTimes(1)
  })

  it('does not send or sign when the approval recheck fails', async () => {
    mocks.allowance.mockRejectedValue(new Error('RPC unavailable'))
    await act(async () => {
      await expect(
        execute.mutateAsync({ id: 'first', quote: currentQuote }),
      ).rejects.toThrow('RPC unavailable')
    })
    expect(mocks.send).not.toHaveBeenCalled()
    expect(mocks.sign).not.toHaveBeenCalled()
    expect(executions.isSubmitting).toBe(false)
  })

  it('does not send when current-state simulation fails', async () => {
    mocks.estimate.mockRejectedValue(new Error('Insufficient balance'))
    await act(async () => {
      await expect(
        execute.mutateAsync({ id: 'first', quote: currentQuote }),
      ).rejects.toThrow('Insufficient balance')
    })
    expect(mocks.send).not.toHaveBeenCalled()
    expect(executions.isSubmitting).toBe(false)
    expect(mocks.failed).toHaveBeenCalledOnce()
    expect(mocks.info).not.toHaveBeenCalled()
    expect(review.open).toBe(false)
    expect(confirmation.open).toBe(true)
  })

  it('refreshes transaction fees after gas estimation and before sending', async () => {
    const fees = {
      type: 'eip1559',
      gasPrice: undefined,
      maxFeePerGas: 44_000_000n,
      maxPriorityFeePerGas: 1_000_000n,
    }
    mocks.fees.mockResolvedValue(fees)

    await act(async () => {
      await execute.mutateAsync({ id: 'first', quote: currentQuote })
    })

    expect(mocks.fees).toHaveBeenCalledWith(
      currentQuote.fromChainId,
      expect.objectContaining({ estimateGas: mocks.estimate }),
    )
    expect(mocks.estimate.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.fees.mock.invocationCallOrder[0],
    )
    expect(mocks.fees.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.send.mock.invocationCallOrder[0],
    )
    expect(mocks.send).toHaveBeenCalledWith(expect.objectContaining(fees))
  })

  it('reports a fee estimation failure without sending or marking the transfer submitted', async () => {
    mocks.fees.mockRejectedValue(new Error('Fee RPC unavailable'))

    await act(async () => {
      await expect(
        execute.mutateAsync({ id: 'first', quote: currentQuote }),
      ).rejects.toThrow('Fee RPC unavailable')
    })

    expect(mocks.send).not.toHaveBeenCalled()
    expect(executions.executions[0]?.submitted).not.toBe(true)
    expect(executions.executions[0]?.sourceStatus).toBe('FAILED')
    expect(executions.isSubmitting).toBe(false)
    expect(mocks.failed).toHaveBeenCalledOnce()
    expect(mocks.info).not.toHaveBeenCalled()
  })

  it.each([
    {
      name: 'transaction',
      signature: false,
      error: new UserRejectedRequestError(new Error('User denied request')),
    },
    {
      name: 'wrapped transaction',
      signature: false,
      error: new TransactionExecutionError(
        new UserRejectedRequestError(new Error('User denied request')),
        { account: null },
      ),
    },
    {
      name: 'typed data signature',
      signature: true,
      error: new UserRejectedRequestError(new Error('User denied request')),
    },
  ])(
    'silently cancels a rejected $name and allows retrying the reviewed quote',
    async ({ signature, error }) => {
      currentQuote = makeExecutionTrade(signature)
      const walletRequest = signature ? mocks.sign : mocks.send
      walletRequest.mockRejectedValueOnce(error)
      render()

      await act(async () => {
        await expect(
          execute.mutateAsync({ id: 'first', quote: currentQuote }),
        ).rejects.toBe(error)
      })

      expect(executions.executions).toHaveLength(1)
      expect(executions.executions[0]?.txHash).toBeUndefined()
      expect(executions.executions[0]?.submitted).not.toBe(true)
      expect(executions.isSubmitting).toBe(false)
      expect(review.open).toBe(true)
      expect(confirmation.open).toBe(false)
      expect(mocks.clear).not.toHaveBeenCalled()
      expect(mocks.failed).not.toHaveBeenCalled()
      expect(mocks.info).not.toHaveBeenCalled()
      expect(mocks.success).not.toHaveBeenCalled()
      expect(mocks.wait).not.toHaveBeenCalled()
      expect(fetchMock).not.toHaveBeenCalledWith(
        '/api/cross-chain/value-transfer/submit-signature',
        expect.anything(),
      )

      await act(async () => {
        await execute.mutateAsync({ id: 'retry', quote: currentQuote })
      })

      expect(walletRequest).toHaveBeenCalledTimes(2)
      expect(executions.executions).toHaveLength(2)
      expect(executions.executions[1]).toMatchObject({
        id: 'retry',
        quote: currentQuote,
        submitted: true,
        sourceStatus: 'SUCCESS',
      })
      expect(executions.isSubmitting).toBe(false)
      expect(review.open).toBe(false)
      expect(confirmation.open).toBe(true)
      expect(mocks.clear).toHaveBeenCalledOnce()
      expect(mocks.clear).toHaveBeenCalledWith(currentQuote)
      expect(mocks.success).toHaveBeenCalledOnce()
      expect(mocks.failed).not.toHaveBeenCalled()
      expect(mocks.info).not.toHaveBeenCalled()
    },
  )

  it('retains a broadcast hash and uncertainty when source confirmation times out', async () => {
    mocks.wait.mockRejectedValueOnce(new Error('RPC timeout'))
    await act(async () => {
      await expect(
        execute.mutateAsync({ id: 'first', quote: currentQuote }),
      ).rejects.toThrow('RPC timeout')
    })
    expect(executions.executions[0]).toMatchObject({
      txHash,
      submitted: true,
      sourceStatus: 'PENDING',
    })
    expect(mocks.info).toHaveBeenCalledOnce()
    expect(mocks.failed).not.toHaveBeenCalled()
    expect(review.open).toBe(false)
    expect(confirmation.open).toBe(true)
    act(() => {
      expect(executions.mutate.beginExecution('duplicate', currentQuote)).toBe(
        false,
      )
    })
  })

  it('tracks confirmed bridge reverts as failed', async () => {
    mocks.wait.mockResolvedValueOnce({
      status: 'reverted',
      transactionHash: txHash,
    })
    await act(async () => {
      await expect(
        execute.mutateAsync({ id: 'first', quote: currentQuote }),
      ).rejects.toThrow('reverted')
    })
    expect(executions.executions[0]).toMatchObject({
      txHash,
      sourceStatus: 'FAILED',
    })
    expect(mocks.failed).toHaveBeenCalledOnce()
  })

  it('submits Aori signatures with existing approval and tracks by quote ID', async () => {
    currentQuote = makeExecutionTrade(true)
    render()
    await act(async () => {
      await execute.mutateAsync({ id: 'first', quote: currentQuote })
    })
    expect(mocks.send).not.toHaveBeenCalled()
    expect(mocks.sign).toHaveBeenCalledWith(
      expect.objectContaining({ primaryType: 'Order', account: sender }),
    )
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/cross-chain/value-transfer/submit-signature',
      expect.objectContaining({
        body: JSON.stringify({
          quoteId: currentQuote.quote.id,
          signatures: ['0x1234'],
        }),
      }),
    )
    expect(executions.executions[0]).toMatchObject({
      submitted: true,
      sourceStatus: 'SUCCESS',
    })
    expect(executions.executions[0]?.txHash).toBeUndefined()
  })

  it('shows source progress while the signature submission response is pending', async () => {
    currentQuote = makeExecutionTrade(true)
    const submission = Promise.withResolvers<Response>()
    const baseFetch = fetchMock.getMockImplementation()
    fetchMock.mockImplementation(async (...args) => {
      if (String(args[0]).endsWith('/submit-signature'))
        return submission.promise
      if (!baseFetch) throw new Error('Missing mock')
      return baseFetch(...args)
    })
    render()

    await act(async () => {
      execute.mutate({ id: 'first', quote: currentQuote })
      await vi.waitFor(() =>
        expect(fetchMock).toHaveBeenCalledWith(
          '/api/cross-chain/value-transfer/submit-signature',
          expect.anything(),
        ),
      )
    })

    expect(review.open).toBe(false)
    expect(confirmation.open).toBe(true)
    expect(executions.isSubmitting).toBe(true)
    expect(executions.executions[0]?.txHash).toBeUndefined()
    expect(
      getLayerZeroExecutionStepStates(executions.executions[0]).source,
    ).toBe(StepState.Pending)
    expect(mocks.success).not.toHaveBeenCalled()

    await act(async () => {
      submission.resolve(Response.json({}))
      await vi.waitFor(() => expect(mocks.success).toHaveBeenCalledOnce())
    })
    expect(executions.isSubmitting).toBe(false)
    expect(executions.executions[0]?.sourceStatus).toBe('SUCCESS')
  })

  it('retains signature submission uncertainty if its response is lost', async () => {
    currentQuote = makeExecutionTrade(true)
    const baseFetch = fetchMock.getMockImplementation()
    fetchMock.mockImplementation(async (...args) => {
      if (String(args[0]).endsWith('/submit-signature'))
        throw new Error('HTTP timeout')
      if (!baseFetch) throw new Error('Missing mock')
      return baseFetch(...args)
    })
    render()
    await act(async () => {
      await expect(
        execute.mutateAsync({ id: 'first', quote: currentQuote }),
      ).rejects.toThrow('HTTP timeout')
    })
    expect(executions.executions[0]).toMatchObject({
      submitted: true,
      sourceStatus: 'PENDING',
    })
    expect(mocks.info).toHaveBeenCalledOnce()
  })
})
