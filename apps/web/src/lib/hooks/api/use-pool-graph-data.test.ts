import { EvmChainId, SushiSwapProtocol } from 'sushi/evm'
import { expect, it, vi } from 'vitest'
import { usePoolGraphData } from './use-pool-graph-data'

const { getV4PoolBuckets, useQuery } = vi.hoisted(() => ({
  getV4PoolBuckets: vi.fn(),
  useQuery:
    vi.fn<
      (options: {
        queryKey: readonly unknown[]
        queryFn(): Promise<unknown>
      }) => void
    >(),
}))

vi.mock('@sushiswap/graph-client/data-api', () => ({
  getV4PoolBuckets,
  isSushiSwapV4ChainId: (chainId: number) => chainId === EvmChainId.ROBINHOOD,
}))

vi.mock('@tanstack/react-query', () => ({
  keepPreviousData: vi.fn(),
  useQuery,
}))

it('loads V4 history by pool ID and keys the cache by protocol', async () => {
  const poolId =
    '0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
  const chainId = EvmChainId.ROBINHOOD
  const protocol = SushiSwapProtocol.SUSHISWAP_V4
  const day = { id: 'day', date: 100, volumeUSD: 100, feesUSD: 3 }
  const hour = { id: 'hour', date: 200, volumeUSD: 10, feesUSD: 1 }
  const buckets = { dayBuckets: [day], hourBuckets: [hour] }
  getV4PoolBuckets.mockResolvedValueOnce(buckets)

  usePoolGraphData({ poolAddress: poolId, chainId, protocol })

  const query = useQuery.mock.lastCall?.[0]
  expect(query?.queryKey).toEqual([
    'usePoolGraphData',
    { poolAddress: poolId, chainId, protocol },
  ])
  await expect(query?.queryFn()).resolves.toEqual(buckets)
  expect(getV4PoolBuckets).toHaveBeenCalledExactlyOnceWith({ chainId, poolId })
})
