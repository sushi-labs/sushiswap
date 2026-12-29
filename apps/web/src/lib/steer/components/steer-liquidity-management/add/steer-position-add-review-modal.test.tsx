/** @vitest-environment jsdom */

import type { VaultV1 } from '@sushiswap/graph-client/data-api'
import { DialogTrigger } from '@sushiswap/ui'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { SteerAccountPosition } from 'src/lib/steer/hooks/use-steer-account-position'
import { Amount, Percent } from 'sushi'
import { EvmChainId, USDC, WNATIVE } from 'sushi/evm'
import type { Hash, TransactionReceipt } from 'viem'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SteerPositionAddReviewModal } from './steer-position-add-review-modal'

type HandleSubmission = (hash: Hash) => void | Promise<void>

const mocks = vi.hoisted(() => ({
  waitForTransactionReceipt: vi.fn(),
  refetchChain: vi.fn(),
  refetchPosition: vi.fn<() => Promise<void>>(),
}))

vi.mock('src/lib/wallet/hooks/use-connection', () => ({
  useConnection: () => ({
    address: '0x0000000000000000000000000000000000000001',
    chain: { id: chainId },
  }),
}))
vi.mock('wagmi', () => ({
  usePublicClient: () => ({
    waitForTransactionReceipt: mocks.waitForTransactionReceipt,
  }),
  useSimulateContract: () => ({ data: { request: {} } }),
  useWriteContract: ({
    mutation,
  }: {
    mutation: {
      onMutate(): HandleSubmission
      onSuccess(
        hash: Hash,
        request: unknown,
        handleSubmission: HandleSubmission,
      ): void | Promise<void>
    }
  }) => {
    const [submittedHash, setSubmittedHash] = useState<Hash>()
    return {
      mutateAsync: async (request: unknown) => {
        const handleSubmission = mutation.onMutate()
        await mutation.onSuccess(hash, request, handleSubmission)
        setSubmittedHash(hash)
        return hash
      },
      isPending: false,
      data: submittedHash,
    }
  },
}))
vi.mock('@sushiswap/notifications', () => ({
  createErrorToast: vi.fn(),
  createToast: ({ promise }: { promise: Promise<unknown> }) =>
    promise.catch(() => undefined),
}))
vi.mock(
  'src/lib/hooks',
  () => import('src/lib/hooks/use-token-amount-dollar-values'),
)
vi.mock('src/lib/hooks/use-slippage-tolerance', () => ({
  useSlippageTolerance: () => [new Percent({ numerator: 1, denominator: 100 })],
}))
vi.mock('src/lib/steer/hooks/use-steer-account-position', () => ({
  useSteerAccountPosition: () => ({
    data: accountPosition,
    refetch: mocks.refetchPosition,
  }),
}))
vi.mock('src/lib/wagmi/systems/checker/provider', () => ({
  useApproved: () => ({ approved: true }),
}))
vi.mock('~evm/_common/ui/balance-provider/use-refetch-balances', () => ({
  useRefetchBalances: () => ({ refetchChain: mocks.refetchChain }),
}))
vi.mock('~evm/_common/ui/price-provider/price-provider/use-prices', () => ({
  usePrices: () => ({ data: prices }),
}))
vi.mock('./steer-position-add-provider', () => ({
  useSteerPositionAddDerivedInfo: () => ({ currencies, parsedAmounts }),
}))

const chainId = EvmChainId.BASE
const hash = '0x1234'
const vaultAddress = '0xe51c514fefcfeb28cc78a83b0ba954baa2c38a12'
const currencies = {
  CURRENCY_A: WNATIVE[chainId],
  CURRENCY_B: USDC[chainId],
}
const parsedAmounts = {
  CURRENCY_A: Amount.fromHuman(currencies.CURRENCY_A, '0.0025'),
  CURRENCY_B: Amount.fromHuman(currencies.CURRENCY_B, '0.22'),
}
const prices = new Map([
  [currencies.CURRENCY_A.address, 1600],
  [currencies.CURRENCY_B.address, 1],
])
const vault: VaultV1 = {
  id: `${chainId}:${vaultAddress}`,
  address: vaultAddress,
  poolAddress: '0x0000000000000000000000000000000000000002',
  chainId,
  token0: {
    id: `${chainId}:${currencies.CURRENCY_A.address}`,
    address: currencies.CURRENCY_A.address,
    chainId,
    name: 'Wrapped Ether',
    symbol: 'WETH',
    decimals: 18,
  },
  token1: {
    id: `${chainId}:${currencies.CURRENCY_B.address}`,
    address: currencies.CURRENCY_B.address,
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
const emptyPosition: SteerAccountPosition = {
  id: vault.id,
  address: vault.address,
  chainId,
  steerTokenSupply: 1n,
  steerTokenBalance: 0n,
  token0Balance: 0n,
  token1Balance: 0n,
}
const existingPosition: SteerAccountPosition = {
  ...emptyPosition,
  steerTokenBalance: 1n,
  token0Balance: Amount.fromHuman(currencies.CURRENCY_A, '0.0075').amount,
  token1Balance: Amount.fromHuman(currencies.CURRENCY_B, '0.65').amount,
}

let accountPosition: SteerAccountPosition | undefined
let container: HTMLDivElement
let root: Root

function openPreview(onSubmitted = vi.fn(), onConfirmed = vi.fn()): void {
  act(() =>
    root.render(
      <SteerPositionAddReviewModal
        vault={vault}
        onSuccess={onSubmitted}
        onConfirmed={onConfirmed}
      >
        <DialogTrigger asChild>
          <button type="button">Preview</button>
        </DialogTrigger>
      </SteerPositionAddReviewModal>,
    ),
  )
  act(() => container.querySelector('button')?.click())
}

function getPreviewValue(label: string): string | undefined {
  const labels = document.querySelectorAll('[role="dialog"] span')
  const labelElement = Array.from(labels).find(
    (span) => span.textContent === label,
  )
  return (
    labelElement?.parentElement?.nextElementSibling?.textContent ?? undefined
  )
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  accountPosition = undefined
  mocks.waitForTransactionReceipt.mockReset()
  mocks.refetchChain.mockReset()
  mocks.refetchPosition.mockReset().mockResolvedValue(undefined)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

it.each([
  {
    scenario: 'an existing position',
    position: existingPosition,
    currentValue: '$12.65',
    projectedValue: '$16.87',
  },
  {
    scenario: 'a first deposit',
    position: emptyPosition,
    currentValue: undefined,
    projectedValue: '$4.22',
  },
  {
    scenario: 'an unavailable current position',
    position: undefined,
    currentValue: undefined,
    projectedValue: '—',
  },
])('shows the projected value for $scenario', (testCase) => {
  accountPosition = testCase.position
  openPreview()

  expect(getPreviewValue('Current Position Value')).toBe(testCase.currentValue)
  expect(getPreviewValue('New Position Value')).toBe(testCase.projectedValue)
})

it.each(['success', 'reverted'] as const)(
  'waits for the deposit receipt before notifying the vault dialog, status=%s',
  async (status) => {
    const receipt =
      Promise.withResolvers<
        Pick<TransactionReceipt, 'status' | 'transactionHash'>
      >()
    const onSubmitted = vi.fn()
    const onConfirmed = vi.fn()
    mocks.waitForTransactionReceipt.mockReturnValue(receipt.promise)

    openPreview(onSubmitted, onConfirmed)
    const confirm = document.querySelector<HTMLButtonElement>(
      '[testdata-id="confirm-add-liquidity-button"]',
    )
    expect(confirm).not.toBeNull()
    await act(async () => confirm?.click())

    expect(mocks.waitForTransactionReceipt).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ hash }),
    )
    expect(onSubmitted).toHaveBeenCalledOnce()
    expect(document.body.textContent).toContain('Confirming')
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
    expect(document.body.textContent).toContain(
      status === 'success'
        ? 'You successfully added liquidity'
        : 'Something went wrong confirming the transaction.',
    )
  },
)
