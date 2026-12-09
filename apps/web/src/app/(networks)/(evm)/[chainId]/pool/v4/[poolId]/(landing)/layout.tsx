import { Container } from '@sushiswap/ui'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { getEvmChainById } from 'sushi/evm'
import { PoolHeader } from '~evm/[chainId]/pool/_ui/pool-header'
import { getV4PoolOrNotFound } from '../_lib/get-cached-v4-pool'
import Loading from '../loading'

interface LayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string; poolId: string }>
}

export default function Layout(props: LayoutProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <LayoutContent {...props} />
    </Suspense>
  )
}

async function LayoutContent({
  children,
  params,
}: LayoutProps): Promise<ReactElement> {
  const { poolId, pool } = await getV4PoolOrNotFound(params)
  const chain = getEvmChainById(pool.chainId)

  return (
    <>
      <Container maxWidth="7xl" className="pt-6 md:pt-10 px-4">
        <PoolHeader
          backUrl={`/${chain.key}/explore/pools`}
          address={poolId}
          pool={pool}
          apy={{ rewards: pool.incentiveApr, fees: pool.feeApr1d }}
          showAddLiquidityButton
        />
      </Container>
      <section className="flex flex-col flex-1">
        <Container maxWidth="7xl" className="px-4 py-10">
          {children}
        </Container>
      </section>
    </>
  )
}
