import { isSmartPoolChainId } from '@sushiswap/graph-client/data-api'
import { Container } from '@sushiswap/ui'
import { notFound } from 'next/navigation'
import type { ReactElement } from 'react'
import { VaultsContent } from './_ui/vaults-content'
import { VaultsHeader } from './_ui/vaults-header'

export default async function VaultsPage({
  params,
}: {
  params: Promise<{ chainId: string }>
}): Promise<ReactElement> {
  const chainId = Number((await params).chainId)

  if (!isSmartPoolChainId(chainId)) return notFound()

  return (
    <Container maxWidth="7xl" className="px-4 pt-7 md:pt-10 mb-8">
      <div className="mb-6">
        <VaultsHeader />
      </div>
      <VaultsContent chainId={chainId} />
    </Container>
  )
}
