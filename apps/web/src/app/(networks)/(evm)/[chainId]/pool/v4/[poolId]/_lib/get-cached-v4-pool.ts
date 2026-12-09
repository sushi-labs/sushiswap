import {
  getV4Pool,
  isSushiSwapV4ChainId,
  type RawV4Pool,
  type SushiSwapV4ChainId,
} from '@sushiswap/graph-client/data-api'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { type Hex, isHash } from 'viem'

// Share a request between metadata and page components without caching
// missing pool data across requests while newly created pools are indexed.
const fetchPool = cache((chainId: SushiSwapV4ChainId, poolId: Hex) =>
  getV4Pool({ chainId, poolId }, { retries: 3 }),
)

export function getCachedV4Pool({
  chainId,
  poolId,
}: {
  chainId: SushiSwapV4ChainId
  poolId: Hex
}): Promise<RawV4Pool | null> {
  return fetchPool(chainId, poolId)
}

export async function getV4PoolOrNotFound(
  params: Promise<{ chainId: string; poolId: string }>,
): Promise<{ poolId: Hex; pool: RawV4Pool }> {
  const { chainId: routeChainId, poolId } = await params
  const chainId = Number(routeChainId)
  if (!isSushiSwapV4ChainId(chainId) || !isHash(poolId)) return notFound()

  const pool = await getCachedV4Pool({ chainId, poolId })
  if (!pool) return notFound()

  return { poolId, pool }
}
