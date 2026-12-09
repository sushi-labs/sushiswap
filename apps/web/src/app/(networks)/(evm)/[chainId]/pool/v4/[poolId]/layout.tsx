import { isSushiSwapV4ChainId } from '@sushiswap/graph-client/data-api'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import type { Metadata } from 'next/types'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { isHash } from 'viem'
import { getCachedV4Pool } from './_lib/get-cached-v4-pool'
import Loading from './loading'

interface LayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string; poolId: string }>
}

export async function generateMetadata({
  params,
}: Pick<LayoutProps, 'params'>): Promise<Metadata> {
  const { chainId: routeChainId, poolId } = await params
  const chainId = Number(routeChainId)
  if (!isSushiSwapV4ChainId(chainId) || !isHash(poolId)) return {}

  const pool = await getCachedV4Pool({ chainId, poolId })
  if (!pool) return {}

  return {
    title: `BUY & SELL ${pool.token0.symbol}/${pool.token1.symbol}`,
  }
}

export default function Layout(props: LayoutProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <LayoutContent {...props} />
    </Suspense>
  )
}

async function LayoutContent({
  children,
  params,
}: LayoutProps): Promise<ReactElement> {
  await connection()
  const { poolId } = await params
  if (!isHash(poolId)) return notFound()

  return <>{children}</>
}
