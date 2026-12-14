import {
  isSmartPoolChainId,
  SmartPoolChainIds,
} from '@sushiswap/graph-client/data-api'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { getStaticChainParams } from '../get-static-chain-params'
import { Header } from '../header'

export const metadata: Metadata = {
  title: 'Vaults',
  description: 'Explore and manage liquidity vaults on Sushi.',
}

export function generateStaticParams(): ReturnType<
  typeof getStaticChainParams
> {
  return getStaticChainParams(SmartPoolChainIds)
}

export default async function VaultsLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ chainId: string }>
}): Promise<ReactElement> {
  const chainId = Number((await params).chainId)

  if (!isSmartPoolChainId(chainId)) return notFound()

  return (
    <>
      <Suspense fallback={<div className="h-[56px] w-full" />}>
        <Header chainId={chainId} networks={SmartPoolChainIds} />
      </Suspense>
      <Suspense>
        <main className="flex flex-col h-full flex-1">{children}</main>
      </Suspense>
    </>
  )
}
