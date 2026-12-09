import { type ReactElement, Suspense } from 'react'
import { ConcentratedLiquidityProvider } from '~evm/[chainId]/_ui/concentrated-liquidity-provider'
import { getV4PoolOrNotFound } from '../../_lib/get-cached-v4-pool'
import Loading from '../../loading'
import { NewV4Position } from './_ui/new-v4-position'

interface PageProps {
  params: Promise<{ chainId: string; poolId: string }>
}

export default function V4PositionCreatePage(props: PageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <V4PositionCreateContent {...props} />
    </Suspense>
  )
}

async function V4PositionCreateContent({
  params,
}: PageProps): Promise<ReactElement> {
  const { pool, poolId } = await getV4PoolOrNotFound(params)

  return (
    <ConcentratedLiquidityProvider key={poolId}>
      <NewV4Position chainId={pool.chainId} poolId={poolId} rawPool={pool} />
    </ConcentratedLiquidityProvider>
  )
}
