/** @vitest-environment jsdom */

import { act, type ComponentProps, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { WalletNamespace } from 'src/lib/wallet/types'
import { Amount, Percent, Price } from 'sushi'
import {
  EvmChainId,
  EvmToken,
  NonfungiblePositionManager,
  Position,
  SushiSwapV3Pool,
  TickMath,
  USDG,
  WETH9,
} from 'sushi/evm'
import type { Hash, TransactionReceipt } from 'viem'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AddSectionReviewModalConcentrated } from './add-section-review-modal-concentrated'

const mocks = vi.hoisted(() => ({
  connected: true,
  otherWallet: false,
  send: vi.fn(),
  simulate: vi.fn(() => ({ isError: false })),
  waitForTransactionReceipt: vi.fn(),
}))
vi.mock('src/lib/wallet/hooks/use-connection', () => ({
  useConnection: () => ({
    address: mocks.connected
      ? '0x0000000000000000000000000000000000000001'
      : undefined,
    chain: mocks.connected ? { id: EvmChainId.ROBINHOOD } : undefined,
  }),
}))
vi.mock('wagmi', () => ({
  useCall: mocks.simulate,
  usePublicClient: () => ({
    waitForTransactionReceipt: mocks.waitForTransactionReceipt,
  }),
  useSendTransaction: ({
    mutation,
  }: {
    mutation: { onSuccess(hash: Hash): void }
  }) => ({
    mutateAsync: async (request: unknown) => {
      const hash = await mocks.send(request)
      await mutation.onSuccess(hash)
      return hash
    },
    isPending: false,
  }),
  useWaitForTransactionReceipt: () => ({ status: 'pending' }),
}))
vi.mock('@sushiswap/notifications', () => ({
  createToast: ({ promise }: { promise: Promise<unknown> }) =>
    promise.catch(() => undefined),
  createErrorToast: vi.fn(),
}))
vi.mock('src/lib/wallet', () => ({
  useWalletConnection: (namespace?: WalletNamespace) => ({
    isConnected: mocks.connected || (!namespace && mocks.otherWallet),
    isPending: false,
    isRestoring: false,
  }),
}))
vi.mock('src/lib/wagmi/components/connect-button', () => ({
  ConnectButton: ({ children }: { children: ReactNode }) => (
    <button type="button">{children}</button>
  ),
}))
vi.mock('src/lib/wagmi/systems/checker', async () => {
  const { Connect } = await import('src/lib/wagmi/systems/checker/connect')
  return { Checker: { Connect } }
})
vi.mock('src/lib/hooks/use-slippage-tolerance', () => ({
  useSlippageTolerance: () => [
    new Percent({ numerator: 50, denominator: 10000 }),
  ],
}))
vi.mock('src/lib/hooks/use-token-amount-dollar-values', () => ({
  useTokenAmountDollarValues: () => [1, 0.5],
}))
vi.mock('src/lib/wagmi/hooks/utils/hooks/use-transaction-deadline', () => ({
  useTransactionDeadline: () => ({ data: 1n }),
  getDefaultTTL: () => 30n,
}))
vi.mock('~evm/_common/ui/balance-provider/use-refetch-balances', () => ({
  useRefetchBalances: () => ({ refetchChain: vi.fn() }),
}))
vi.mock('src/lib/transaction-dialog', () => ({
  DialogProvider: ({ children }: { children: ReactNode }) => children,
  DialogReview: ({
    children,
  }: {
    children(props: { confirm(): void }): ReactNode
  }) => children({ confirm: vi.fn() }),
  DialogConfirm: () => null,
}))
vi.mock('@sushiswap/ui', async (importOriginal) => {
  const original = await importOriginal<typeof import('@sushiswap/ui')>()
  function Container({ children }: { children: ReactNode }): ReactNode {
    return <div>{children}</div>
  }
  return {
    ...original,
    DialogContent: Container,
    DialogHeader: Container,
    DialogFooter: Container,
    DialogTitle: Container,
    DialogDescription: Container,
    SettingsOverlay: Container,
  }
})

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let root: Root
let container: HTMLDivElement
const coin = new EvmToken({
  chainId: EvmChainId.ROBINHOOD,
  address: '0x6330d8c3178a418788df01a47479c0ce7ccf450b',
  decimals: 18,
  symbol: 'COIN',
  name: 'Coinbase',
})
const extremePool = new SushiSwapV3Pool(
  USDG[EvmChainId.ROBINHOOD],
  coin,
  500,
  TickMath.MAX_SQRT_RATIO - 1n,
  0n,
  TickMath.MAX_TICK - 1,
)

function fullRangePosition(amount1: bigint): Position {
  return Position.fromAmount1({
    pool: extremePool,
    tickLower: -887270,
    tickUpper: 887270,
    amount1,
  })
}

async function render({
  position,
  existingPosition,
  ...reviewProps
}: Partial<
  ComponentProps<typeof AddSectionReviewModalConcentrated>
> = {}): Promise<void> {
  await act(async () => {
    root.render(
      <AddSectionReviewModalConcentrated
        chainId={position?.pool.chainId ?? EvmChainId.ETHEREUM}
        feeAmount={500}
        token0={position?.pool.token0 ?? WETH9[EvmChainId.ETHEREUM]}
        token1={position?.pool.token1}
        input0={undefined}
        input1={undefined}
        existingPosition={existingPosition}
        position={position}
        price={undefined}
        pricesAtTicks={{}}
        ticksAtLimit={{}}
        noLiquidity={!position}
        tokenId={existingPosition ? '1' : undefined}
        onSuccess={vi.fn()}
        {...reviewProps}
      >
        Preview
      </AddSectionReviewModalConcentrated>,
    )
  })
}
beforeEach(() => {
  mocks.connected = true
  mocks.otherWallet = false
  mocks.send.mockReset()
  mocks.simulate.mockClear()
  mocks.waitForTransactionReceipt.mockReset()
  container = document.createElement('div')
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  vi.restoreAllMocks()
})

it.each(['success', 'reverted'] as const)(
  'reports added liquidity only after a successful receipt, receipt status=%s',
  async (status) => {
    const hash = '0x1234'
    const receipt =
      Promise.withResolvers<
        Pick<TransactionReceipt, 'status' | 'transactionHash'>
      >()
    mocks.send.mockResolvedValue(hash)
    mocks.waitForTransactionReceipt.mockReturnValue(receipt.promise)
    const position = fullRangePosition(100n * 10n ** 18n)
    const onLiquidityAdded = vi.fn()
    // Clearing the deposit amounts removes the review below Checker.Amounts.
    const onSuccess = vi.fn(() => root.render(null))
    await render({
      position,
      existingPosition: position,
      onSuccess,
      onLiquidityAdded,
    })

    await act(async () => {
      container
        .querySelector<HTMLButtonElement>(
          '[testdata-id="confirm-add-liquidity-button"]',
        )
        ?.click()
    })
    expect(onSuccess).toHaveBeenCalledOnce()
    expect(container.childElementCount).toBe(0)
    expect(mocks.waitForTransactionReceipt).toHaveBeenCalledWith(
      expect.objectContaining({ hash }),
    )
    expect(onLiquidityAdded).not.toHaveBeenCalled()

    await act(async () => {
      receipt.resolve({ status, transactionHash: hash })
    })
    expect(onLiquidityAdded).toHaveBeenCalledTimes(status === 'success' ? 1 : 0)
  },
)

it('shows price bounds, their USD values and the supplied deposit amounts', async () => {
  const token0 = USDG[EvmChainId.ROBINHOOD]
  const review = {
    chainId: token0.chainId,
    token0,
    token1: coin,
    input0: Amount.fromHuman(token0, '4.5'),
    input1: Amount.fromHuman(coin, '7'),
    price: Price.fromHuman(token0, coin, '2'),
    pricesAtTicks: {
      LOWER: Price.fromHuman(token0, coin, '1'),
      UPPER: Price.fromHuman(token0, coin, '3'),
    },
  }

  await render(review)
  expect(container.textContent).toContain('Minimum Price1 COIN$0.50 (-50%)')
  expect(container.textContent).toContain('Starting Price2 COIN$1.00')
  expect(container.textContent).toContain('Maximum Price3 COIN$1.50 (50%)')
  expect(container.textContent).toContain('4.5 USDG')
  expect(container.textContent).toContain('7 COIN')

  await render({
    ...review,
    noLiquidity: false,
    ticksAtLimit: { LOWER: true, UPPER: true },
    input1: undefined,
  })
  expect(container.textContent).toContain('Minimum Price0 COIN')
  expect(container.textContent).toContain('Market Price2 COIN$1.00')
  expect(container.textContent).toContain('Maximum Price∞ COIN')
  expect(container.textContent?.match(/\$/g)).toHaveLength(1)
  expect(container.textContent).not.toContain('(50%)')
  expect(container.textContent).not.toContain('(-50%)')
  expect(container.textContent).toContain('4.5 USDG')
  expect(container.textContent).not.toContain('7 COIN')
})

it.each([false, true])(
  'requires an EVM wallet after disconnecting during review, other wallet=%s',
  async (otherWallet) => {
    await render()
    expect(container.textContent).toContain('Add Liquidity')
    mocks.connected = false
    mocks.otherWallet = otherWallet
    await render()
    expect(container.textContent).toContain('Connect EVM Wallet')
    expect(
      container.querySelector('[testdata-id="confirm-add-liquidity-button"]'),
    ).toBeNull()
    expect(mocks.send).not.toHaveBeenCalled()
  },
)

it.each([false, true])(
  'blocks a nonzero deposit that rounds to zero liquidity, existing position=%s',
  async (increase) => {
    const position = fullRangePosition(10n ** 18n)
    expect(position.liquidity).toBe(0n)
    const prepare = vi.spyOn(NonfungiblePositionManager, 'addCallParameters')

    await render({
      position,
      existingPosition: increase
        ? fullRangePosition(100n * 10n ** 18n)
        : undefined,
    })

    expect(prepare).not.toHaveBeenCalled()
    expect(mocks.simulate).toHaveBeenLastCalledWith(
      expect.objectContaining({ query: { enabled: false } }),
    )
    expect(container.textContent).toContain(
      'This deposit rounds to zero liquidity. Adjust the amount or price range.',
    )
    const confirm = container.querySelector<HTMLButtonElement>(
      '[testdata-id="confirm-add-liquidity-button"]',
    )
    expect(confirm?.disabled).toBe(true)
    act(() => confirm?.click())
    expect(mocks.send).not.toHaveBeenCalled()
  },
)

it.each([false, true])(
  'prepares a valid single-sided position after correcting the range, existing position=%s',
  async (increase) => {
    const zeroPosition = fullRangePosition(10n ** 18n)
    const position = Position.fromAmount1({
      pool: extremePool,
      tickLower: 220520,
      tickUpper: 226210,
      amount1: 10n ** 18n,
    })
    expect(position.liquidity).toBeGreaterThan(0n)
    expect(position.amount0.amount).toBe(0n)
    const existingPosition = increase ? position : undefined
    const prepare = vi.spyOn(NonfungiblePositionManager, 'addCallParameters')

    await render({ position: zeroPosition, existingPosition })
    await render({ position, existingPosition })

    expect(prepare).toHaveBeenCalledTimes(1)
    expect(prepare).toHaveBeenCalledWith(
      position,
      expect.objectContaining(
        increase
          ? { tokenId: '1' }
          : { recipient: '0x0000000000000000000000000000000000000001' },
      ),
    )
    expect(mocks.simulate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.stringMatching(/^0x/),
        query: { enabled: true },
      }),
    )
    expect(container.textContent).not.toContain('rounds to zero liquidity')
    expect(
      container.querySelector<HTMLButtonElement>(
        '[testdata-id="confirm-add-liquidity-button"]',
      )?.disabled,
    ).toBe(false)
  },
)

it('continues preparing two-sided deposits into an empty pool at a usable price', async () => {
  const pool = new SushiSwapV3Pool(
    extremePool.token0,
    extremePool.token1,
    500,
    TickMath.getSqrtRatioAtTick(224752),
    0n,
    224752,
  )
  const position = Position.fromAmount1({
    pool,
    tickLower: 220520,
    tickUpper: 226210,
    amount1: 10n ** 18n,
  })
  expect(position.amount0.amount).toBeGreaterThan(0n)
  expect(position.amount1.amount).toBeGreaterThan(0n)

  await render({ position })

  expect(mocks.simulate).toHaveBeenLastCalledWith(
    expect.objectContaining({
      data: expect.stringMatching(/^0x/),
      query: { enabled: true },
    }),
  )
  expect(
    container.querySelector<HTMLButtonElement>(
      '[testdata-id="confirm-add-liquidity-button"]',
    )?.disabled,
  ).toBe(false)
})
