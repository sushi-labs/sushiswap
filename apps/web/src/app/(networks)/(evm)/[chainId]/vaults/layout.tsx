import {
  isSmartPoolChainId,
  SmartPoolChainIds,
} from '@sushiswap/graph-client/data-api'
import { Container } from '@sushiswap/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { getStaticChainParams } from '../get-static-chain-params'
import { Header } from '../header'
import { VaultsHeader } from './_ui/vaults-header'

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
      <Header chainId={chainId} networks={SmartPoolChainIds} />
      <Suspense>
        <main className="flex flex-col h-full flex-1">
          <Container maxWidth="7xl" className="px-4 pt-7 md:pt-10 mb-6">
            <VaultsHeader />
          </Container>
          <section className="flex flex-col flex-1">{children}</section>
        </main>
      </Suspense>
    </>
  )
}
