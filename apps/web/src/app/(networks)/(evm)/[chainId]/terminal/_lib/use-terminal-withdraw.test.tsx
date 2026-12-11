/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Amount } from 'sushi'
import {
  type EvmAddress,
  type EvmCurrency,
  EvmNative,
  EvmToken,
} from 'sushi/evm'
import { encodeEventTopics, erc20Abi, numberToHex, zeroAddress } from 'viem'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  terminalPortfolioQueryKey,
  terminalTransferBalanceQueryKey,
} from './use-terminal-portfolio'
import { useTerminalWithdraw } from './use-terminal-withdraw'

const mocks = vi.hoisted(() => ({
  errorToast: vi.fn(),
  failedToast: vi.fn(),
  infoToast: vi.fn(),
  send: vi.fn(),
  successToast: vi.fn(),
  wait: vi.fn(),
}))

vi.mock('@sushiswap/notifications', () => ({
  createErrorToast: mocks.errorToast,
  createFailedToast: mocks.failedToast,
  createInfoToast: mocks.infoToast,
  createSuccessToast: mocks.successToast,
}))

vi.mock('src/lib/wagmi/transactions/terminal-transaction-client', () => ({
  sendTerminalTransaction: mocks.send,
}))

vi.mock('wagmi', () => ({
  usePublicClient: () => ({
    chain: { id: 4663 },
    waitForTransactionReceipt: mocks.wait,
  }),
}))

const chainId = 4663
const address = '0x0000000000000000000000000000000000000001'
const recipient = '0x0000000000000000000000000000000000000002'
const hash = `0x${'01'.repeat(32)}` as const
const replacementHash = `0x${'02'.repeat(32)}` as const
const native = EvmNative.fromChainId(chainId)
const token = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000003',
  decimals: 6,
  name: 'Test Token',
  symbol: 'TEST',
})

let root: Root

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.resetAllMocks()
  mocks.failedToast.mockResolvedValue(undefined)
  mocks.infoToast.mockResolvedValue(undefined)
  mocks.send.mockResolvedValue(hash)
  mocks.successToast.mockResolvedValue(undefined)
  root = createRoot(document.createElement('div'))
})

afterEach(() => {
  act(() => root.unmount())
  vi.unstubAllGlobals()
})

function renderWithdrawal() {
  let transfer: ReturnType<typeof useTerminalWithdraw>
  const queryClient = new QueryClient()

  function Harness() {
    transfer = useTerminalWithdraw({ chainId, address })
    return null
  }

  act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Harness />
      </QueryClientProvider>,
    ),
  )

  return {
    queryClient,
    submit(amount: Amount<EvmCurrency>, destination: EvmAddress = recipient) {
      transfer.withdraw({ amount, recipient: destination })
    },
    waitForSettlement(status: 'success' | 'error', error?: string) {
      return act(async () => {
        await vi.waitFor(() => {
          const mutation = queryClient.getMutationCache().getAll()[0]
          expect(mutation?.state.status).toBe(status)
          if (error) expect(mutation?.state.error?.message).toBe(error)
        })
      })
    },
  }
}

it('shows withdrawal toasts and refreshes balances after the replacement confirms', async () => {
  const receipt = Promise.withResolvers<{
    status: 'success'
    transactionHash: typeof hash
  }>()
  mocks.wait.mockReturnValue(receipt.promise)
  const transfer = renderWithdrawal()
  const portfolioKey = terminalPortfolioQueryKey(chainId, address)
  const sourceBalanceKey = terminalTransferBalanceQueryKey(chainId, address)
  const recipientBalanceKey = terminalTransferBalanceQueryKey(
    chainId,
    recipient,
  )
  for (const key of [portfolioKey, sourceBalanceKey, recipientBalanceKey]) {
    transfer.queryClient.setQueryData(key, 1n)
  }

  await act(async () => {
    transfer.submit(new Amount(native, 100n))
    transfer.submit(new Amount(native, 200n))
  })

  expect(mocks.send).toHaveBeenCalledExactlyOnceWith({
    chainId,
    address,
    transaction: { chainId, to: recipient, value: 100n },
  })
  expect(mocks.infoToast).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      account: address,
      type: 'send',
      chainId,
      summary: 'Submitting withdrawal…',
    }),
  )
  expect(mocks.successToast).not.toHaveBeenCalled()
  expect(transfer.queryClient.getQueryState(portfolioKey)?.isInvalidated).toBe(
    false,
  )

  await act(async () => {
    mocks.wait.mock.calls[0]?.[0].onReplaced({
      reason: 'repriced',
      transaction: { hash: replacementHash },
    })
    receipt.resolve({ status: 'success', transactionHash: replacementHash })
  })
  await transfer.waitForSettlement('success')
  expect(mocks.successToast).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      chainId,
      txHash: replacementHash,
      summary: 'Withdrawal confirmed.',
    }),
  )
  for (const key of [portfolioKey, sourceBalanceKey, recipientBalanceKey]) {
    expect(transfer.queryClient.getQueryState(key)?.isInvalidated).toBe(true)
  }
})

it.each([
  {
    currency: native,
    destination: address,
    value: 100n,
    error: 'Enter a valid recipient other than your terminal wallet.',
  },
  {
    currency: native,
    destination: zeroAddress,
    value: 100n,
    error: 'Enter a valid recipient other than your terminal wallet.',
  },
  {
    currency: native,
    destination: recipient,
    value: 0n,
    error: 'Review the asset and amount for this withdrawal.',
  },
  {
    currency: EvmNative.fromChainId(1),
    destination: recipient,
    value: 100n,
    error: 'Review the asset and amount for this withdrawal.',
  },
] as const)(
  'rejects unsafe recipient and amount combinations before sending',
  async ({ currency, destination, value, error }) => {
    const transfer = renderWithdrawal()
    await act(async () =>
      transfer.submit(new Amount(currency, value), destination),
    )
    await transfer.waitForSettlement('error', error)
    expect(mocks.send).not.toHaveBeenCalled()
  },
)

it('shows a submission error without a transaction notification', async () => {
  const error = 'Terminal sign-in is unavailable'
  mocks.send.mockRejectedValue(new Error(error))
  const transfer = renderWithdrawal()

  await act(async () => transfer.submit(new Amount(native, 100n)))
  await transfer.waitForSettlement('error', error)

  expect(mocks.errorToast).toHaveBeenCalledExactlyOnceWith(error, false)
  expect(mocks.failedToast).not.toHaveBeenCalled()
  expect(mocks.successToast).not.toHaveBeenCalled()
})

it('does not report a reverted withdrawal as successful', async () => {
  mocks.wait.mockResolvedValue({ status: 'reverted', transactionHash: hash })
  const transfer = renderWithdrawal()

  await act(async () => transfer.submit(new Amount(native, 100n)))

  await transfer.waitForSettlement('error', 'The withdrawal did not complete.')
  expect(mocks.failedToast).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      chainId,
      txHash: hash,
      summary: 'The withdrawal did not complete.',
    }),
  )
  expect(mocks.errorToast).not.toHaveBeenCalled()
  expect(mocks.successToast).not.toHaveBeenCalled()
})

it('requires a matching ERC-20 transfer to report success', async () => {
  const tokenLog = {
    address: token.address,
    topics: encodeEventTopics({
      abi: erc20Abi,
      eventName: 'Transfer',
      args: { from: address, to: recipient },
    }),
    data: numberToHex(100n, { size: 32 }),
  }
  mocks.wait
    .mockResolvedValueOnce({
      status: 'success',
      transactionHash: hash,
      logs: [],
    })
    .mockResolvedValueOnce({
      status: 'success',
      transactionHash: hash,
      logs: [tokenLog],
    })
  const firstTransfer = renderWithdrawal()

  await act(async () => firstTransfer.submit(new Amount(token, 100n)))
  await firstTransfer.waitForSettlement(
    'error',
    'The transaction did not confirm a transfer to the recipient.',
  )
  expect(mocks.successToast).not.toHaveBeenCalled()

  const secondTransfer = renderWithdrawal()
  await act(async () => secondTransfer.submit(new Amount(token, 100n)))
  await secondTransfer.waitForSettlement('success')
})
