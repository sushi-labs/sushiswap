import type { RawV3Pool } from '@sushiswap/graph-client/data-api'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { isEvmAddress, isSushiSwapV3ChainId } from 'sushi/evm'
import { getPoolMetadata } from '../../../_lib/pool-metadata'
import { getCachedV3Pool } from '../_lib/get-cached-v3-pool'
import { PoolPageV3 } from './_ui/pool-page-v3'

type PoolPageProps = {
  params: Promise<{ chainId: string; address: string }>
}

async function getPool(
  params: PoolPageProps['params'],
): Promise<RawV3Pool | null> {
  const { chainId: _chainId, address } = await params
  const chainId = +_chainId

  if (!isSushiSwapV3ChainId(chainId) || !isEvmAddress(address)) {
    return null
  }

  return getCachedV3Pool({ chainId, address })
}

export async function generateMetadata({
  params,
}: PoolPageProps): Promise<Metadata> {
  const pool = await getPool(params)
  if (!pool) return {}

  return getPoolMetadata({
    chainId: pool.chainId,
    address: pool.address,
    version: 'v3',
    poolName: `${pool.token0.symbol}/${pool.token1.symbol}`,
  })
}

export default async function PoolPage({ params }: PoolPageProps) {
  const pool = await getPool(params)
  if (!pool) return notFound()

  return <PoolPageV3 pool={pool} />
}
