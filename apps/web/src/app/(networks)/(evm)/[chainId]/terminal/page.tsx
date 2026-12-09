import {
  getTerminalDiscoverPools,
  isTerminalChainId,
} from '@sushiswap/graph-client/data-api'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { getEvmChainById } from 'sushi/evm'
import { Discover } from './discover/discover'
import { DiscoverSkeleton } from './discover/discover-skeleton'

async function RankedPools({
  params,
}: {
  params: Promise<{ chainId: string }>
}) {
  const chainId = Number((await params).chainId)
  if (!isTerminalChainId(chainId)) return notFound()

  const initial = await getTerminalDiscoverPools({
    chainId,
    interval: 'ONE_DAY',
  })

  return (
    <Discover
      chainId={chainId}
      root={`/${getEvmChainById(chainId).key}/terminal`}
      initial={initial}
    />
  )
}

export default function TerminalPage({
  params,
}: {
  params: Promise<{ chainId: string }>
}) {
  return (
    <Suspense fallback={<DiscoverSkeleton />}>
      <RankedPools params={params} />
    </Suspense>
  )
}
