import { QueryClient } from '@tanstack/react-query'
import { type EvmAddress, EvmChainId, type MerklChainId } from 'sushi/evm'
import { zeroHash } from 'viem'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  type ClaimableRewards,
  onMerklRewardsClaimed,
  useClaimableRewards,
} from './use-claimable-rewards'

const { readContracts, useQuery } = vi.hoisted(() => ({
  readContracts: vi.fn(),
  useQuery:
    vi.fn<
      (options: {
        queryKey: readonly unknown[]
        queryFn(context: {
          client: QueryClient
        }): Promise<Record<MerklChainId, ClaimableRewards>>
      }) => void
    >(),
}))
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQuery,
}))
vi.mock('@wagmi/core', () => ({ readContracts }))
vi.mock('wagmi', () => ({ useConfig: () => ({}) }))

const account = '0x0000000000000000000000000000000000000001'
const token = '0x0000000000000000000000000000000000000002'
const { POLYGON, BASE } = EvmChainId
const fetchRewards = vi.fn<typeof fetch>()
const client = new QueryClient()

function query(chainIds?: MerklChainId[], owner: EvmAddress = account) {
  useClaimableRewards({ account: owner, chainIds })
  const { queryKey, queryFn } = useQuery.mock.lastCall![0]
  return { queryKey, queryFn: () => queryFn({ client }) }
}

function reward(amount = '10', claimed = '2', address: EvmAddress = token) {
  return {
    root: '0x01',
    recipient: account,
    amount,
    claimed,
    pending: '0',
    proofs: ['0x02'],
    token: { address, chainId: BASE, symbol: 'TEST', decimals: 0, price: 1 },
  }
}

function mockMerkl(...rewards: ReturnType<typeof reward>[]): void {
  fetchRewards.mockResolvedValueOnce(
    Response.json([{ chain: { id: BASE }, rewards }]),
  )
}

function claimed(amount: bigint) {
  return { status: 'success', result: [amount, 0, zeroHash] }
}

beforeEach(() => {
  vi.stubGlobal('window', { location: { origin: 'http://localhost' } })
  vi.stubGlobal('fetch', fetchRewards)
})

afterEach(() => {
  client.clear()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

it('returns an empty result for a successful empty response', async () => {
  fetchRewards.mockResolvedValueOnce(Response.json([]))
  await expect(query([POLYGON]).queryFn()).resolves.toEqual({})
  expect(readContracts).not.toHaveBeenCalled()
})

it('reports an error when all requested chains fail', async () => {
  fetchRewards.mockResolvedValueOnce(Response.json([], { status: 503 }))
  fetchRewards.mockRejectedValueOnce(new Error('Network unavailable'))
  await expect(query([POLYGON, BASE]).queryFn()).rejects.toThrow('HTTP 503')
})

it('retains successful chain rewards when another chain fails', async () => {
  fetchRewards.mockRejectedValueOnce(new Error('Network unavailable'))
  mockMerkl(reward())
  readContracts.mockResolvedValueOnce([claimed(1n)])
  await expect(query([POLYGON, BASE]).queryFn()).resolves.toMatchObject({
    [BASE]: { totalRewardsUSD: 8 },
  })
})

it('checks stale rewards on a fresh load and keeps cumulative claim inputs for the remaining tokens', async () => {
  const paidToken = '0x0000000000000000000000000000000000000003'
  mockMerkl(reward('8', '1', paidToken), reward(), reward('5', '5'))
  readContracts.mockResolvedValueOnce([claimed(9n), claimed(6n)])

  const data = await query([BASE]).queryFn()

  expect(readContracts).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({
      contracts: [paidToken, token].map((address) =>
        expect.objectContaining({
          chainId: BASE,
          functionName: 'claimed',
          args: [account, address],
        }),
      ),
    }),
  )
  expect(data[BASE].rewardAmounts[token].amount).toBe(4n)
  expect(data[BASE].rewardAmountsUSD).toEqual({ [token]: 4 })
  expect(data[BASE].totalRewardsUSD).toBe(4)
  expect(data[BASE].claimArgs).toEqual([[account], [token], [10n], [['0x02']]])
})

it('removes only the confirmed chain from the beneficiary’s cached totals', async () => {
  const base = query([BASE])
  const all = query([BASE, POLYGON])
  const other = query([BASE], '0x0000000000000000000000000000000000000004')
  mockMerkl(reward())
  readContracts.mockResolvedValueOnce([claimed(2n)])
  const data = await base.queryFn()
  const polygon = { ...data[BASE], chainId: POLYGON }
  client.setQueryData(base.queryKey, data)
  client.setQueryData(all.queryKey, { ...data, [POLYGON]: polygon })
  client.setQueryData(other.queryKey, data)

  onMerklRewardsClaimed(client, data[BASE])

  expect(client.getQueryData(base.queryKey)).toEqual({})
  expect(client.getQueryData(all.queryKey)).toEqual({ [POLYGON]: polygon })
  expect(client.getQueryState(all.queryKey)?.isInvalidated).toBe(true)
  expect(client.getQueryData(other.queryKey)).toEqual(data)
  expect(client.getQueryState(other.queryKey)?.isInvalidated).toBe(false)
})

it('keeps confirmed claims out of stale responses and shows only newly earned rewards', async () => {
  mockMerkl(reward())
  readContracts.mockResolvedValue([claimed(2n)])
  const data = await query([BASE]).queryFn()
  onMerklRewardsClaimed(client, data[BASE])

  mockMerkl(reward())
  await expect(query([BASE]).queryFn()).resolves.toEqual({})
  expect(readContracts).toHaveBeenCalledOnce()
  mockMerkl(reward('13'))
  await expect(query([BASE]).queryFn()).resolves.toMatchObject({
    [BASE]: {
      totalRewardsUSD: 3,
      claimArgs: [[account], [token], [13n], [['0x02']]],
    },
  })

  client.clear()
  mockMerkl(reward())
  readContracts.mockResolvedValueOnce([claimed(10n)])
  await expect(query([BASE]).queryFn()).resolves.toEqual({})
})

it('reports unavailable claim data instead of a zero balance when every contract read fails', async () => {
  fetchRewards.mockResolvedValueOnce(Response.json([]))
  mockMerkl(reward())
  readContracts.mockResolvedValueOnce([
    { status: 'failure', error: new Error('RPC unavailable') },
  ])
  await expect(query([POLYGON, BASE]).queryFn()).rejects.toThrow(
    'RPC unavailable',
  )
})

it('uses separate cache keys for different chain selections', () => {
  const polygon = query([POLYGON]).queryKey
  expect(polygon).not.toEqual(query([BASE]).queryKey)
  expect(polygon).not.toEqual(query().queryKey)
})
