import { isSushiSwapV4ChainId } from '@sushiswap/graph-client/data-api'
import { notFound } from 'next/navigation'
import type { ReactElement } from 'react'
import { AddV4PoolForm } from './_ui/add-v4-pool-form'

export default async function Page({
  params,
}: {
  params: Promise<{ chainId: string }>
}): Promise<ReactElement> {
  const chainId = Number((await params).chainId)
  if (!isSushiSwapV4ChainId(chainId)) return notFound()

  return <AddV4PoolForm chainId={chainId} />
}
