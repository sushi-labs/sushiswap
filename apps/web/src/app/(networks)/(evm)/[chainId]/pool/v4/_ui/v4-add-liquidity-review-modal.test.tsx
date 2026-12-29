/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import {
  computeSushiSwapV4PoolId,
  SushiSwapV4Pool,
  SushiSwapV4Position,
} from 'src/lib/pool/v4/sdk'
import { Percent } from 'sushi'
import {
  EvmChainId,
  EvmToken,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  sushiSwapV4CLPositionManagerAbi_initializePool,
  sushiSwapV4CLPositionManagerAbi_modifyLiquidities,
  sushiSwapV4CLPositionManagerAbi_multicall,
  TickMath,
} from 'sushi/evm'
import { decodeFunctionData, encodeFunctionResult, type Hex } from 'viem'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { V4AddLiquidityReviewModal } from './v4-add-liquidity-review-modal'

const mocks = vi.hoisted(() => ({
  confirm: vi.fn(),
  send: vi.fn<(transaction: { data: Hex }) => Promise<Hex>>(),
  readSlot0: vi.fn(),
  simulate: vi.fn(),
  errorToast: vi.fn(),
}))

vi.mock('@wagmi/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@wagmi/core')>()),
  getConnection: () => connection,
}))
vi.mock('src/lib/wallet/hooks/use-connection', () => ({
  useConnection: () => ({ ...connection, chain: { id: chainId } }),
}))
vi.mock('wagmi', () => ({
  useConfig: () => ({}),
  usePublicClient: () => ({
    call: mocks.simulate,
    readContract: mocks.readSlot0,
    waitForTransactionReceipt: vi.fn(() => new Promise(() => {})),
  }),
  useSendTransaction: () => ({ isPending: false, mutateAsync: mocks.send }),
}))
vi.mock('@sushiswap/notifications', () => ({
  createToast: vi.fn(),
  createErrorToast: mocks.errorToast,
}))
vi.mock('@sushiswap/telemetry', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sushiswap/telemetry')>()),
  sendAnalyticsEvent: vi.fn(),
  useTrace: () => ({}),
}))
vi.mock('src/lib/logger', () => ({ logger: { error: vi.fn() } }))
vi.mock('src/lib/wagmi/systems/checker', () => {
  const PassThrough = ({ children }: { children: ReactNode }) => children
  return { Checker: { Connect: PassThrough, Network: PassThrough } }
})
vi.mock('src/lib/wagmi/hooks/approvals/hooks/use-permit2-permit-batch', () => ({
  usePermit2PermitBatch: () => ({
    isPermitRequired: false,
    isSigning: false,
    sign: async () => undefined,
    refetch: vi.fn(),
  }),
}))
vi.mock('~evm/_common/ui/balance-provider/use-balance', () => ({
  useAmountBalance: () => ({}),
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
  }) => children({ confirm: mocks.confirm }),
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
  }
})

const chainId = EvmChainId.ROBINHOOD
const connection = {
  address: '0x0000000000000000000000000000000000000001',
  chainId,
  connector: { uid: 'test-wallet' },
}
const token0 = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000002',
  decimals: 18,
  symbol: 'TOKEN0',
  name: 'Token 0',
})
const token1 = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000003',
  decimals: 18,
  symbol: 'TOKEN1',
  name: 'Token 1',
})
const tickCurrent = 100
const pool = new SushiSwapV4Pool({
  currencyA: token0,
  currencyB: token1,
  poolManager: SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
  fee: 500,
  tickSpacing: 10,
  sqrtRatioX96: TickMath.getSqrtRatioAtTick(tickCurrent),
  tickCurrent,
  liquidity: 0n,
})
const position = new SushiSwapV4Position({
  pool,
  tickLower: 0,
  tickUpper: 200,
  liquidity: 1_000_000n,
})
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

beforeEach(() => {
  vi.resetAllMocks()
  queryClient = new QueryClient()
  container = document.createElement('div')
  root = createRoot(container)
  mocks.readSlot0.mockResolvedValue([0n, 0, 0, 0])
  mocks.send.mockResolvedValue('0x1234')
})

afterEach(() => {
  act(() => root.unmount())
  queryClient.clear()
})

function setSimulatedInitializationTick(tick: number): void {
  const initializeResult = encodeFunctionResult({
    abi: sushiSwapV4CLPositionManagerAbi_initializePool,
    functionName: 'initializePool',
    result: tick,
  })
  mocks.simulate.mockResolvedValue({
    data: encodeFunctionResult({
      abi: sushiSwapV4CLPositionManagerAbi_multicall,
      functionName: 'multicall',
      result: [initializeResult, '0x'],
    }),
  })
}

async function submitLiquidity(createPool: boolean): Promise<void> {
  act(() => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <V4AddLiquidityReviewModal
          chainId={chainId}
          currencyA={token0}
          currencyB={token1}
          derived={{
            position,
            price: pool.currency0Price,
            pricesAtTicks: { LOWER: undefined, UPPER: undefined },
            ticksAtLimit: { LOWER: false, UPPER: false },
            createPool,
            invertPrice: false,
          }}
          maxAmounts={[]}
          deadline={1000n}
          slippageTolerance={new Percent({ numerator: 5, denominator: 1000 })}
          onSuccess={vi.fn()}
        >
          Preview
        </V4AddLiquidityReviewModal>
      </QueryClientProvider>,
    )
  })

  const button = container.querySelector<HTMLButtonElement>(
    '[testdata-id="confirm-add-liquidity-button"]',
  )
  if (!button) throw new Error('Missing liquidity confirmation button')
  expect(button.textContent).toBe(createPool ? 'Create Pool' : 'Add Liquidity')
  await act(async () => button.click())
}

it('initializes the pool at the reviewed price and mints in one transaction', async () => {
  setSimulatedInitializationTick(tickCurrent)
  await submitLiquidity(true)

  expect(mocks.readSlot0).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      address: pool.poolManager,
      functionName: 'getSlot0',
      args: [pool.poolId],
    }),
  )
  const transaction = mocks.send.mock.lastCall?.[0]
  expect(transaction).toBeDefined()
  if (!transaction) throw new Error('Missing pool creation transaction')
  expect(mocks.simulate).toHaveBeenCalledExactlyOnceWith(transaction)
  expect(mocks.confirm).toHaveBeenCalledOnce()

  const {
    args: [calls],
  } = decodeFunctionData({
    abi: sushiSwapV4CLPositionManagerAbi_multicall,
    data: transaction.data,
  })
  expect(calls).toHaveLength(2)
  const initialization = decodeFunctionData({
    abi: sushiSwapV4CLPositionManagerAbi_initializePool,
    data: calls[0],
  })
  expect(initialization.functionName).toBe('initializePool')
  expect(computeSushiSwapV4PoolId(initialization.args[0])).toBe(pool.poolId)
  expect(initialization.args[1]).toBe(pool.sqrtRatioX96)
  expect(
    decodeFunctionData({
      abi: sushiSwapV4CLPositionManagerAbi_modifyLiquidities,
      data: calls[1],
    }).functionName,
  ).toBe('modifyLiquidities')
})

it('does not send creation if the latest pool state is already initialized', async () => {
  mocks.readSlot0.mockResolvedValue([pool.sqrtRatioX96, tickCurrent, 0, 0])
  await submitLiquidity(true)

  expect(mocks.simulate).not.toHaveBeenCalled()
  expect(mocks.send).not.toHaveBeenCalled()
  expect(mocks.errorToast).toHaveBeenCalledWith(
    expect.stringContaining('Review the current pool price'),
    true,
  )
})

it('does not send when the simulated initialization returns a sentinel', async () => {
  setSimulatedInitializationTick(2 ** 23 - 1)
  await submitLiquidity(true)

  expect(mocks.simulate).toHaveBeenCalledOnce()
  expect(mocks.send).not.toHaveBeenCalled()
  expect(mocks.errorToast).toHaveBeenCalledWith(
    expect.stringContaining('Could not initialize the pool'),
    true,
  )
})

it('mints into an existing pool without an initialization call', async () => {
  mocks.simulate.mockResolvedValue({})
  await submitLiquidity(false)

  expect(mocks.readSlot0).not.toHaveBeenCalled()
  const transaction = mocks.send.mock.lastCall?.[0]
  if (!transaction) throw new Error('Missing liquidity transaction')
  expect(
    decodeFunctionData({
      abi: sushiSwapV4CLPositionManagerAbi_modifyLiquidities,
      data: transaction.data,
    }).functionName,
  ).toBe('modifyLiquidities')
})
