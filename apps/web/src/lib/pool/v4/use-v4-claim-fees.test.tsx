/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { SUSHISWAP_V4_MSG_SENDER, SushiSwapV4Action } from 'src/lib/pool/v4/sdk'
import {
  EvmChainId,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_POSITION_MANAGER,
  sushiSwapV4CLPositionManagerAbi_modifyLiquidities,
} from 'sushi/evm'
import {
  decodeAbiParameters,
  decodeFunctionData,
  type Hash,
  parseAbiParameters,
  zeroAddress,
  zeroHash,
} from 'viem'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useV4ClaimFees } from './use-v4-claim-fees'
import { getV4ClaimFeesCalldata } from './v4-claim-fees-call'

const mocks = vi.hoisted(() => ({
  getBlock: vi.fn(),
  call: vi.fn(),
  send: vi.fn(),
  receipt: vi.fn(),
  refresh: vi.fn(),
  readPosition: vi.fn(),
  readFees: vi.fn(),
  feesCollected: vi.fn(),
  createErrorToast: vi.fn(),
  changeWallet: false,
}))

vi.mock('@wagmi/core', () => ({
  getConnection: () => ({
    ...wallet,
    address: mocks.changeWallet ? otherOwner : owner,
  }),
}))
vi.mock('src/lib/wallet/hooks/use-connection', () => ({
  useConnection: () => wallet,
}))
vi.mock('wagmi', () => ({
  useConfig: () => ({}),
  usePublicClient: () => ({
    getBlock: mocks.getBlock,
    call: mocks.call,
    waitForTransactionReceipt: mocks.receipt,
  }),
  useSendTransaction: () => ({ mutateAsync: mocks.send }),
}))
vi.mock('src/lib/wagmi/hooks/utils/hooks/use-transaction-deadline', () => ({
  useTransactionDeadline: () => ({ data: deadline }),
}))
vi.mock('~evm/_common/ui/balance-provider/use-refetch-balances', () => ({
  useRefetchBalances: () => ({ refetchChain: mocks.refresh }),
}))
vi.mock('@sushiswap/notifications', () => ({
  createToast: vi.fn(),
  createErrorToast: mocks.createErrorToast,
}))
vi.mock('src/lib/logger', () => ({
  logger: { error: vi.fn() },
}))
vi.mock('./use-v4-positions', () => ({
  readV4PositionDetails: mocks.readPosition,
  readV4PositionFees: mocks.readFees,
  onV4PositionFeesCollected: mocks.feesCollected,
}))

const chainId = EvmChainId.ROBINHOOD
const owner = '0x0000000000000000000000000000000000000003'
const otherOwner = '0x0000000000000000000000000000000000000004'
const wallet = { address: owner, chainId, connector: { uid: 'test-wallet' } }
const deadline = 1000n
const token0 = '0x0000000000000000000000000000000000000010'
const token1 = '0x0000000000000000000000000000000000000020'
const poolId = zeroHash
const confirmedHash =
  '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
const poolKey = {
  currency0: zeroAddress,
  currency1: token0,
  hooks: zeroAddress,
  fee: 500,
  parameters: zeroHash,
  poolManager: SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
} as const
const positions = [
  { tokenId: 42n, poolId },
  { tokenId: 43n, poolId },
]

let root: Root
let queryClient: QueryClient
let claimFees: ReturnType<typeof useV4ClaimFees>
let otherEntry: ReturnType<typeof useV4ClaimFees>

function Probe(): null {
  claimFees = useV4ClaimFees({ chainId, owner, positions })
  return null
}

function OtherEntry(): null {
  otherEntry = useV4ClaimFees({ chainId, owner, positions: positions.slice(1) })
  return null
}

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

beforeEach(() => {
  vi.resetAllMocks()
  mocks.changeWallet = false
  mocks.getBlock.mockResolvedValue({ timestamp: deadline - 1n })
  mocks.call.mockResolvedValue({})
  mocks.send.mockResolvedValue(zeroHash)
  mocks.readPosition.mockImplementation(
    (_config: unknown, _chainId: unknown, tokenId: bigint) =>
      Promise.resolve({ tokenId, owner, poolId, poolKey }),
  )
  mocks.readFees.mockResolvedValue({ amount0: 1n, amount1: 0n })
  queryClient = new QueryClient()
  root = createRoot(document.createElement('div'))
  act(() => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <Probe />
        <OtherEntry />
      </QueryClientProvider>,
    )
  })
})

afterEach(() => {
  act(() => root.unmount())
  queryClient.clear()
})

it('encodes only fee collection and takes credits for both currencies to the caller', () => {
  const calldata = getV4ClaimFeesCalldata(
    [
      { tokenId: 42n, poolKey },
      {
        tokenId: 43n,
        poolKey: { ...poolKey, currency0: token0, currency1: token1 },
      },
    ],
    deadline,
  )

  const { functionName, args } = decodeFunctionData({
    abi: sushiSwapV4CLPositionManagerAbi_modifyLiquidities,
    data: calldata,
  })
  expect(functionName).toBe('modifyLiquidities')
  expect(args[1]).toBe(deadline)
  const [actions, params] = decodeAbiParameters(
    parseAbiParameters('bytes, bytes[]'),
    args[0],
  )
  const expectedActions = [
    SushiSwapV4Action.CL_DECREASE_LIQUIDITY,
    SushiSwapV4Action.TAKE_PAIR,
    SushiSwapV4Action.CL_DECREASE_LIQUIDITY,
    SushiSwapV4Action.TAKE_PAIR,
  ]
  expect(actions).toBe(
    `0x${expectedActions.map((action) => action.toString(16).padStart(2, '0')).join('')}`,
  )
  const decreaseParams = parseAbiParameters(
    'uint256, uint256, uint128, uint128, bytes',
  )
  const takeParams = parseAbiParameters('address, address, address')
  expect(decodeAbiParameters(decreaseParams, params[0])).toEqual([
    42n,
    0n,
    0n,
    0n,
    '0x',
  ])
  expect(decodeAbiParameters(takeParams, params[1])).toEqual([
    zeroAddress,
    token0,
    SUSHISWAP_V4_MSG_SENDER,
  ])
  expect(decodeAbiParameters(decreaseParams, params[2])).toEqual([
    43n,
    0n,
    0n,
    0n,
    '0x',
  ])
  expect(decodeAbiParameters(takeParams, params[3])).toEqual([
    token0,
    token1,
    SUSHISWAP_V4_MSG_SENDER,
  ])
})

it.each(['success', 'reverted'] as const)(
  'sends one simulated transaction and refreshes only after a successful receipt (%s)',
  async (status) => {
    const receipt = Promise.withResolvers<{
      status: typeof status
      transactionHash: Hash
    }>()
    mocks.receipt.mockReturnValue(receipt.promise)

    await act(async () => {
      const first = claimFees.claim()
      await expect(claimFees.claim()).resolves.toBeUndefined()
      await expect(first).resolves.toBe(zeroHash)
    })

    expect(mocks.call).toHaveBeenCalledOnce()
    expect(mocks.send).toHaveBeenCalledOnce()
    expect(mocks.send).toHaveBeenCalledWith({
      chainId,
      account: owner,
      to: SUSHISWAP_V4_CL_POSITION_MANAGER[chainId],
      value: 0n,
      data: getV4ClaimFeesCalldata(
        positions.map(({ tokenId }) => ({ tokenId, poolKey })),
        deadline,
      ),
    })
    expect(claimFees.isPending).toBe(true)
    expect(mocks.feesCollected).not.toHaveBeenCalled()
    await act(async () => {
      await expect(otherEntry.claim()).resolves.toBeUndefined()
    })
    expect(mocks.send).toHaveBeenCalledOnce()

    await act(async () =>
      receipt.resolve({ status, transactionHash: confirmedHash }),
    )

    expect(claimFees.isPending).toBe(false)
    if (status === 'success') {
      expect(mocks.feesCollected).toHaveBeenCalledExactlyOnceWith(queryClient, {
        chainId,
        tokenIds: [42n, 43n],
      })
      expect(mocks.refresh).toHaveBeenCalledExactlyOnceWith(chainId)
      expect(claimFees.status).toBe('success')
      expect(claimFees.confirmedHash).toBe(confirmedHash)
    } else {
      expect(mocks.feesCollected).not.toHaveBeenCalled()
      expect(mocks.refresh).not.toHaveBeenCalled()
      expect(claimFees.status).toBe('error')
    }
  },
)

it('omits stale empty positions from a batch with live fees', async () => {
  mocks.readFees
    .mockResolvedValueOnce({ amount0: 0n, amount1: 0n })
    .mockResolvedValueOnce({ amount0: 0n, amount1: 1n })
  mocks.receipt.mockResolvedValue({
    status: 'success',
    transactionHash: zeroHash,
  })

  await act(async () => {
    await expect(claimFees.claim()).resolves.toBe(zeroHash)
  })

  expect(mocks.send).toHaveBeenCalledWith(
    expect.objectContaining({
      data: getV4ClaimFeesCalldata([{ tokenId: 43n, poolKey }], deadline),
    }),
  )
  expect(mocks.feesCollected).toHaveBeenCalledExactlyOnceWith(queryClient, {
    chainId,
    tokenIds: [43n],
  })
})

it('does not send if all reviewed amounts have already been claimed', async () => {
  mocks.readFees.mockResolvedValue({ amount0: 0n, amount1: 0n })

  await act(async () => {
    await expect(claimFees.claim()).resolves.toBeUndefined()
  })

  expect(mocks.call).not.toHaveBeenCalled()
  expect(mocks.send).not.toHaveBeenCalled()
  expect(mocks.createErrorToast).toHaveBeenCalledWith(
    'These positions no longer have fees to claim.',
    true,
  )
})

it('refuses the batch if a reviewed position belongs to a different wallet', async () => {
  mocks.readPosition.mockResolvedValueOnce({
    tokenId: 42n,
    owner: otherOwner,
    poolId,
    poolKey,
  })

  await act(async () => {
    await expect(claimFees.claim()).resolves.toBeUndefined()
  })

  expect(mocks.call).not.toHaveBeenCalled()
  expect(mocks.send).not.toHaveBeenCalled()
})

it('does not send if the wallet changes between simulation and submission', async () => {
  mocks.call.mockImplementationOnce(async () => {
    mocks.changeWallet = true
    return {}
  })

  await act(async () => {
    await expect(claimFees.claim()).resolves.toBeUndefined()
  })

  expect(mocks.call).toHaveBeenCalledOnce()
  expect(mocks.send).not.toHaveBeenCalled()
})
