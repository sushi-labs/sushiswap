import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'
import { parsePositionTokenId } from 'src/lib/wagmi/hooks/positions/position-token-id'
import { getV4PoolOrNotFound } from '../../_lib/get-cached-v4-pool'
import Loading from '../../loading'
import { V4PositionView } from './_ui/v4-position-view'

interface PageProps {
  params: Promise<{ chainId: string; poolId: string; position: string }>
}

export default function V4PositionPage(props: PageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <V4PositionContent {...props} />
    </Suspense>
  )
}

async function V4PositionContent({ params }: PageProps): Promise<ReactElement> {
  const route = await params
  const tokenId = parsePositionTokenId(route.position)
  if (tokenId === undefined) return notFound()

  const { pool, poolId } = await getV4PoolOrNotFound(params)
  return <V4PositionView rawPool={pool} poolId={poolId} tokenId={tokenId} />
}
