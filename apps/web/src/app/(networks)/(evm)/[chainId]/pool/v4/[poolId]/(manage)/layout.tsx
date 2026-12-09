import { Container } from '@sushiswap/ui'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { getV4PoolOrNotFound } from '../_lib/get-cached-v4-pool'
import Loading from '../loading'
import { V4ManagePoolHeader } from './v4-manage-pool-header'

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
  const { pool, poolId } = await getV4PoolOrNotFound(params)

  return (
    <>
      <Container maxWidth="7xl" className="pt-6 px-4">
        <V4ManagePoolHeader poolId={poolId} pool={pool} />
      </Container>
      <section className="flex flex-col flex-1">
        <Container maxWidth="7xl" className="px-4 py-10">
          {children}
        </Container>
      </section>
    </>
  )
}
