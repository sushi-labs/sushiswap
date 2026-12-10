import type { RawV3Pool } from '@sushiswap/graph-client/data-api'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'

import { isEvmAddress, isSushiSwapV3ChainId } from 'sushi/evm'
import { getPoolMetadata } from '../../../_lib/pool-metadata'
import { getCachedV3Pool } from '../_lib/get-cached-v3-pool'
import Loading from '../loading'
import { PoolPageV3 } from './_ui/pool-page-v3'

interface PoolPageProps {
  params: Promise<{ chainId: string; address: string }>
}

export default function PoolPage(props: PoolPageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <PoolPageContent {...props} />
    </Suspense>
  )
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

async function PoolPageContent({
  params,
}: PoolPageProps): Promise<ReactElement> {
  const pool = await getPool(params)
  if (!pool) return notFound()

  return <PoolPageV3 pool={pool} />
}
