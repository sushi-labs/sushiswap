import { nativeToScVal } from '@stellar/stellar-sdk'
import { DEFAULT_TIMEOUT } from '@stellar/stellar-sdk/contract'
import type { StellarContractAddress } from 'sushi/stellar'
import { beforeEach, expect, it, vi } from 'vitest'
import { contractAddresses } from '../soroban/contracts'
import {
  type SwapExactInputParams,
  SwapService,
  simulateSwapFee,
} from './swap-service'

const mocks = vi.hoisted(() => ({
  router: vi.fn(),
  pool: vi.fn(),
  swap: vi.fn(),
  submit: vi.fn(),
  wait: vi.fn(),
}))
vi.mock('../soroban/client', () => ({
  getRouterContractClient: mocks.router,
  getPoolContractClient: mocks.pool,
}))
vi.mock('../soroban/transaction-helpers', () => ({
  submitTransaction: mocks.submit,
  waitForTransaction: mocks.wait,
}))

const account = 'GCOBBPEQOWGFBGHOXJBAH2XENGVSLM72S32S5YARQ5OIES5O6FGEYARQ'
const trade = {
  recipient: 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',
  deadline: 1800000000,
  amountIn: 9007199254740993n,
  amountOutMinimum: 40n,
} as const
const params: SwapExactInputParams = {
  ...trade,
  pools: ['CPOOL1', 'CPOOL2'],
  path: ['CTOKEN1', 'CTOKEN2', 'CTOKEN3'],
  fees: [500, 3000],
}
const hints = [
  { slot: 11n, checkpoint: 2, checkpoint_min: 1 },
  { slot: 12n, checkpoint: 4, checkpoint_min: 3 },
]
const simulation = { transactionData: {}, minResourceFee: '3456' }
const transaction = {
  simulation,
  built: { fee: '103456' },
  result: { isErr: () => false },
  toXDR: vi.fn(() => 'unsigned'),
  signAndSend: vi.fn(),
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.router.mockReturnValue({ swap_exact_input_hints: mocks.swap })
  mocks.pool.mockImplementation(
    ({ contractId }: { contractId: StellarContractAddress }) => ({
      get_oracle_hints: async () => ({
        result: hints[params.pools.indexOf(contractId)],
      }),
    }),
  )
  mocks.swap.mockResolvedValue(transaction)
})

it('simulates the exact route and reads both fees without signing or submitting', async () => {
  await expect(simulateSwapFee(account, params)).resolves.toEqual({
    resourceFee: 3456n,
    maxFee: 103456n,
  })
  expect(mocks.router).toHaveBeenCalledWith({
    contractId: contractAddresses.ROUTER,
    publicKey: account,
  })
  expect(mocks.swap).toHaveBeenCalledExactlyOnceWith(
    {
      params: {
        sender: account,
        recipient: trade.recipient,
        path: params.path,
        fees: params.fees,
        amount_in: params.amountIn,
        amount_out_minimum: params.amountOutMinimum,
        deadline: BigInt(params.deadline),
      },
      hints_by_hop: hints,
    },
    { timeoutInSeconds: DEFAULT_TIMEOUT, fee: 100000 },
  )
  expect(transaction.toXDR).not.toHaveBeenCalled()
  expect(transaction.signAndSend).not.toHaveBeenCalled()
  expect(mocks.submit).not.toHaveBeenCalled()
})

it.each([
  ['missing simulation', { simulation: undefined }],
  ['failed simulation', { simulation: { error: 'simulation failed' } }],
  [
    'required restore',
    { simulation: { ...simulation, restorePreamble: simulation } },
  ],
  ['contract error', { result: { isErr: () => true } }],
  ['missing transaction', { built: undefined }],
  [
    'malformed resource fee',
    { simulation: { ...simulation, minResourceFee: 'NaN' } },
  ],
  ['zero resource fee', { simulation: { ...simulation, minResourceFee: '0' } }],
  ['malformed total fee', { built: { fee: '1.25' } }],
  ['total fee without an inclusion bid', { built: { fee: '3456' } }],
] as const)('rejects a fee estimate with a %s', async (_, overrides) => {
  mocks.swap.mockResolvedValueOnce({ ...transaction, ...overrides })
  await expect(simulateSwapFee(account, params)).rejects.toThrow()
  expect(mocks.submit).not.toHaveBeenCalled()
})

it.each(['direct', 'multi-hop'])(
  'signs and submits a %s swap on execution',
  async (kind) => {
    const service = new SwapService()
    const sign = vi.fn().mockResolvedValue('signed')
    mocks.submit.mockResolvedValue({ hash: 'hash' })
    mocks.wait.mockResolvedValue({
      status: 'SUCCESS',
      returnValue: nativeToScVal(42n, { type: 'i128' }),
    })
    const direct = kind === 'direct'
    const result = direct
      ? await service.swapExactInputSingle(
          account,
          {
            ...trade,
            pool: params.pools[0],
            fee: params.fees[0],
            tokenIn: params.path[0],
            tokenOut: params.path[1],
          },
          sign,
        )
      : await service.swapExactInput(account, params, sign)
    expect(mocks.swap.mock.calls[0][0]).toMatchObject({
      params: {
        path: direct ? params.path.slice(0, 2) : params.path,
        fees: direct ? [params.fees[0]] : params.fees,
      },
      hints_by_hop: direct ? [hints[0]] : hints,
    })
    expect(sign).toHaveBeenCalledExactlyOnceWith('unsigned')
    expect(mocks.submit).toHaveBeenCalledExactlyOnceWith('signed')
    expect(mocks.wait).toHaveBeenCalledExactlyOnceWith('hash')
    expect(result).toEqual({ txHash: 'hash', amountOut: 42n })
  },
)
