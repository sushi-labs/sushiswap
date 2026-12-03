import { Container } from '@sushiswap/ui'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { isStellarContractAddress } from 'sushi/stellar'
import { PoolHeader } from '~stellar/_common/ui/pool-details/pool-header'

export default async function PoolLayout(props: {
  children: React.ReactNode
  params: Promise<{ address: string }>
}) {
  const { children } = props
  const params = await props.params

  const address = decodeURIComponent(params.address)
  if (!isStellarContractAddress(address)) {
    return notFound()
  }

  const headersList = await headers()
  const referer = headersList.get('referer')

  return (
    <>
      <Container maxWidth="7xl" className="px-4 pt-6 md:pt-10">
        <PoolHeader
          address={address}
          backUrl={
            referer?.includes('/pool')
              ? referer?.toString()
              : `/stellar/explore/pools`
          }
        />
      </Container>
      <section className="flex flex-1 flex-col">
        <Container maxWidth="7xl" className="px-4 py-10">
          <div className="md:border-t md:border-accent md:pt-8">{children}</div>
        </Container>
      </section>
    </>
  )
}
