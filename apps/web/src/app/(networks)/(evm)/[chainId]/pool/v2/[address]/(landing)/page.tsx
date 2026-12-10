import type { RawV2Pool } from '@sushiswap/graph-client/data-api'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'

import { isSushiSwapV2ChainId } from 'sushi/evm'
import { isAddress } from 'viem'
import { getPoolMetadata } from '../../../_lib/pool-metadata'
import { getCachedV2Pool } from '../_lib/get-cached-v2-pool'
import Loading from '../loading'
import { PoolPageV2 } from './_ui/pool-page-v2'

interface PoolPageProps {
  params: Promise<{ chainId: string; address: string }>
}

export default function PoolPage({ params }: PoolPageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <PoolPageContent params={params} />
    </Suspense>
  )
}

async function getPool(
  params: PoolPageProps['params'],
): Promise<RawV2Pool | null> {
  const { chainId: _chainId, address } = await params
  const chainId = +_chainId

  if (
    !isSushiSwapV2ChainId(chainId) ||
    !isAddress(address, { strict: false })
  ) {
    return null
  }

  return getCachedV2Pool({ chainId, address })
}

export async function generateMetadata({
  params,
}: PoolPageProps): Promise<Metadata> {
  const pool = await getPool(params)
  if (!pool) return {}

  return getPoolMetadata({
    chainId: pool.chainId,
    address: pool.address,
    version: 'v2',
    poolName: `${pool.token0.symbol}/${pool.token1.symbol}`,
  })
}

async function PoolPageContent({
  params,
}: PoolPageProps): Promise<ReactElement> {
  const pool = await getPool(params)
  if (!pool) return notFound()

  return <PoolPageV2 pool={pool} />
}
