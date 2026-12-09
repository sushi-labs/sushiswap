import { type ReactElement, Suspense } from 'react'
import { getV4PoolOrNotFound } from '../../_lib/get-cached-v4-pool'
import Loading from '../../loading'
import { V4PoolPositions } from './v4-pool-positions'

interface PageProps {
  params: Promise<{ chainId: string; poolId: string }>
}

export default function V4PoolPositionsPage(props: PageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <V4PoolPositionsContent {...props} />
    </Suspense>
  )
}

async function V4PoolPositionsContent({
  params,
}: PageProps): Promise<ReactElement> {
  const { pool, poolId } = await getV4PoolOrNotFound(params)
  return <V4PoolPositions rawPool={pool} poolId={poolId} />
}
