import { type ReactElement, Suspense } from 'react'
import { getV4PoolOrNotFound } from '../_lib/get-cached-v4-pool'
import Loading from '../loading'
import { PoolPageV4 } from './_ui/pool-page-v4'

interface PageProps {
  params: Promise<{ chainId: string; poolId: string }>
}

export default function PoolPage(props: PageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <PoolPageContent {...props} />
    </Suspense>
  )
}

async function PoolPageContent({ params }: PageProps): Promise<ReactElement> {
  const { pool } = await getV4PoolOrNotFound(params)
  return <PoolPageV4 pool={pool} />
}
