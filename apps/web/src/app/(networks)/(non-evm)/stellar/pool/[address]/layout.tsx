import { Container } from '@sushiswap/ui'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { isStellarContractAddress } from 'sushi/stellar'
import { PoolHeader } from '~stellar/_common/ui/pool-details/pool-header'

interface PoolLayoutProps {
  children: ReactNode
  params: Promise<{ address: string }>
}

export default function PoolLayout({
  children,
  params,
}: PoolLayoutProps): ReactElement {
  return (
    <>
      <Container maxWidth="7xl" className="px-4 pt-6 md:pt-10">
        <Suspense fallback={null}>
          <PoolLayoutHeader params={params} />
        </Suspense>
      </Container>
      <section className="flex flex-1 flex-col">
        <Container maxWidth="7xl" className="px-4 py-10">
          <div className="md:border-t md:border-accent md:pt-8">{children}</div>
        </Container>
      </section>
    </>
  )
}

async function PoolLayoutHeader({
  params,
}: Pick<PoolLayoutProps, 'params'>): Promise<ReactElement> {
  const { address: addressParam } = await params
  const address = decodeURIComponent(addressParam)
  if (!isStellarContractAddress(address)) {
    return notFound()
  }

  const headersList = await headers()
  const referer = headersList.get('referer')

  return (
    <PoolHeader
      address={address}
      backUrl={referer?.includes('/pool') ? referer : '/stellar/explore/pools'}
    />
  )
}
