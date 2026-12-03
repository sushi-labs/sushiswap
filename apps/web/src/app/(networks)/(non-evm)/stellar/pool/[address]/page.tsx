import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'
import {
  isStellarContractAddress,
  type StellarContractAddress,
} from 'sushi/stellar'
import { PoolPage } from './_ui/pool-page'
import Loading from './loading'

interface PoolPageProps {
  params: Promise<{
    address: StellarContractAddress
  }>
}

export default function StellarPoolPage({
  params,
}: PoolPageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <StellarPoolPageContent params={params} />
    </Suspense>
  )
}

async function StellarPoolPageContent({
  params,
}: PoolPageProps): Promise<ReactElement> {
  const resolvedParams = await params
  const address = decodeURIComponent(resolvedParams.address)
  if (!isStellarContractAddress(address)) {
    notFound()
  }
  return <PoolPage address={address} />
}
