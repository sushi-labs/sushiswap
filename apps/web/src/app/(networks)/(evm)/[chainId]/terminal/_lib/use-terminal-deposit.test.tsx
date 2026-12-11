/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { getBalanceQueryKey } from '@wagmi/core/query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Amount } from 'sushi'
import { EvmNative, EvmToken } from 'sushi/evm'
import { UserRejectedRequestError } from 'viem'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Connector } from 'wagmi'
import { subscribeTerminalBalanceRefresh } from './terminal-balance-refresh'
import { useTerminalDeposit } from './use-terminal-deposit'
import {
  terminalPortfolioQueryKey,
  terminalTransferBalanceQueryKey,
} from './use-terminal-portfolio'

const mocks = vi.hoisted(() => ({
  errorToast: vi.fn(),
  failedToast: vi.fn(),
  getConnection: vi.fn(),
  infoToast: vi.fn(),
  isPrivyEvmConnector: vi.fn(),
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

vi.mock('@wagmi/core', () => ({ getConnection: mocks.getConnection }))
vi.mock('wagmi', () => ({
  useConfig: () => ({}),
  usePublicClient: () => ({ waitForTransactionReceipt: mocks.wait }),
  useSendTransaction: () => ({ mutateAsync: mocks.send }),
}))
vi.mock('src/lib/wallet/privy/privy-evm-connector', () => ({
  isPrivyEvmConnector: mocks.isPrivyEvmConnector,
}))

const chainId = 4663
const source = '0x00000000000000000000000000000000000000aa'
const address = '0x0000000000000000000000000000000000000002'
const connector = { uid: 'external' } as Connector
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
const onFunded = vi.fn()
let root: Root

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.resetAllMocks()
  mocks.failedToast.mockResolvedValue(undefined)
  mocks.getConnection.mockReturnValue({
    status: 'connected',
    address: source,
    chainId,
    connector,
  })
  mocks.infoToast.mockResolvedValue(undefined)
  mocks.isPrivyEvmConnector.mockReturnValue(false)
  mocks.send.mockResolvedValue(hash)
  mocks.successToast.mockResolvedValue(undefined)
  root = createRoot(document.createElement('div'))
})

afterEach(() => {
  act(() => root.unmount())
  vi.unstubAllGlobals()
})

function renderDeposit(amount: Amount<EvmNative | EvmToken>) {
  let transfer: ReturnType<typeof useTerminalDeposit>
  const queryClient = new QueryClient()

  function Harness() {
    transfer = useTerminalDeposit({ chainId, onFunded })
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
    submit() {
      return act(async () => {
        transfer.deposit({ address, amount, chainId, connector, source })
      })
    },
    waitForError(message: string) {
      return act(async () => {
        await vi.waitFor(() => {
          const mutation = queryClient.getMutationCache().getAll()[0]
          expect(mutation?.state.error?.message).toBe(message)
        })
      })
    },
  }
}

it('pins the funding account, destination, chain and connector and waits for confirmation', async () => {
  const submitted = Promise.withResolvers<typeof hash>()
  const receipt = Promise.withResolvers<{
    status: 'success'
    transactionHash: typeof hash
  }>()
  mocks.send.mockReturnValue(submitted.promise)
  mocks.wait.mockReturnValue(receipt.promise)
  const transfer = renderDeposit(new Amount(native, 100n))
  const refresh = vi.fn()
  const unsubscribe = subscribeTerminalBalanceRefresh(
    transfer.queryClient,
    chainId,
    address,
    refresh,
  )
  const affectedKeys = [
    terminalPortfolioQueryKey(chainId, address),
    [...terminalTransferBalanceQueryKey(chainId, source), token.address],
    getBalanceQueryKey({
      chainId,
      address: '0x00000000000000000000000000000000000000AA',
    }),
  ]
  const valuationKey = ['terminal', 'wallet-valuation', chainId, address]
  for (const key of [...affectedKeys, valuationKey]) {
    transfer.queryClient.setQueryData(key, 1n)
  }

  await transfer.submit()

  expect(mocks.send).toHaveBeenCalledExactlyOnceWith({
    account: source,
    to: address,
    chainId,
    connector,
    value: 100n,
  })
  expect(mocks.infoToast).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      account: source,
      chainId,
      type: 'send',
      summary: 'Submitting deposit…',
    }),
  )
  expect(mocks.wait).not.toHaveBeenCalled()
  expect(mocks.successToast).not.toHaveBeenCalled()

  await act(async () => submitted.resolve(hash))
  expect(mocks.successToast).not.toHaveBeenCalled()
  expect(onFunded).not.toHaveBeenCalled()
  expect(refresh).not.toHaveBeenCalled()

  await act(async () =>
    receipt.resolve({ status: 'success', transactionHash: hash }),
  )

  expect(onFunded).toHaveBeenCalledExactlyOnceWith(address, chainId)
  expect(mocks.successToast).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      account: source,
      chainId,
      txHash: hash,
      summary: 'Deposit confirmed.',
    }),
  )
  expect(refresh).toHaveBeenCalledOnce()
  for (const key of affectedKeys) {
    expect(transfer.queryClient.getQueryState(key)?.isInvalidated).toBe(true)
  }
  expect(transfer.queryClient.getQueryState(valuationKey)?.isInvalidated).toBe(
    false,
  )
  unsubscribe()
})

it('links the deposit confirmation to the repriced transaction', async () => {
  const receipt = Promise.withResolvers<{
    status: 'success'
    transactionHash: typeof replacementHash
  }>()
  mocks.wait.mockReturnValue(receipt.promise)
  const transfer = renderDeposit(new Amount(native, 100n))
  await transfer.submit()

  const [parameters] = mocks.wait.mock.calls[0] ?? []
  await act(async () => {
    parameters.onReplaced({
      reason: 'repriced',
      transaction: { hash: replacementHash },
    })
  })
  expect(mocks.successToast).not.toHaveBeenCalled()
  expect(onFunded).not.toHaveBeenCalled()

  await act(async () =>
    receipt.resolve({ status: 'success', transactionHash: replacementHash }),
  )
  expect(mocks.successToast).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      txHash: replacementHash,
      summary: 'Deposit confirmed.',
    }),
  )
  expect(onFunded).toHaveBeenCalledExactlyOnceWith(address, chainId)
})

it.each([
  { asset: native, status: 'reverted', error: 'The deposit did not complete.' },
  {
    asset: token,
    status: 'success',
    error:
      'The transaction did not confirm a transfer to your terminal wallet.',
  },
])(
  'leaves funding unchanged when confirmation does not establish receipt of funds',
  async ({ asset, status, error }) => {
    mocks.wait.mockResolvedValue({ status, transactionHash: hash, logs: [] })
    const transfer = renderDeposit(new Amount(asset, 100n))

    await transfer.submit()

    await transfer.waitForError(error)
    expect(mocks.failedToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ chainId, txHash: hash, summary: error }),
    )
    expect(mocks.errorToast).not.toHaveBeenCalled()
    expect(mocks.successToast).not.toHaveBeenCalled()
    expect(onFunded).not.toHaveBeenCalled()
  },
)

it('stops before signing when the connected funding account changes', async () => {
  mocks.getConnection.mockReturnValue({
    status: 'connected',
    address,
    chainId,
    connector,
  })
  const transfer = renderDeposit(new Amount(native, 100n))

  await transfer.submit()
  await transfer.waitForError(
    'The funding wallet changed. Review your deposit.',
  )

  expect(mocks.send).not.toHaveBeenCalled()
  expect(mocks.infoToast).not.toHaveBeenCalled()
  expect(mocks.errorToast).toHaveBeenCalledExactlyOnceWith(
    'The funding wallet changed. Review your deposit.',
    false,
  )
  expect(onFunded).not.toHaveBeenCalled()
})

it('shows a wallet decline without a transaction link', async () => {
  mocks.send.mockRejectedValue(new UserRejectedRequestError(new Error()))
  const transfer = renderDeposit(new Amount(native, 100n))

  await transfer.submit()
  await transfer.waitForError('Deposit was declined in your wallet.')

  expect(mocks.errorToast).toHaveBeenCalledExactlyOnceWith(
    'Deposit was declined in your wallet.',
    false,
  )
  expect(mocks.wait).not.toHaveBeenCalled()
  expect(mocks.failedToast).not.toHaveBeenCalled()
  expect(mocks.successToast).not.toHaveBeenCalled()
  expect(onFunded).not.toHaveBeenCalled()
})
