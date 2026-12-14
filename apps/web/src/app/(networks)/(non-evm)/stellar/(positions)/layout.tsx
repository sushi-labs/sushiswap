import { Container } from '@sushiswap/ui'
import { type ReactNode, Suspense } from 'react'
import { PoolsFiltersProvider } from 'src/app/(networks)/_ui/pools-filters-provider'
import { LiquidityHero } from '~stellar/_common/ui/pools/liquidity-hero'
import { PositionStats } from './pool/_ui/position-stats'
import Loading from './pool/loading'

export default function PositionsLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex h-full flex-1 flex-col">
      <Container maxWidth="7xl" className="px-4 pt-7 md:pt-10 mb-6">
        <LiquidityHero activePage="positions" />
      </Container>
      <Container maxWidth="7xl" className="px-4 pb-4">
        <PositionStats />
      </Container>
      <section className="flex flex-1 flex-col">
        <Suspense fallback={<Loading />}>
          <PoolsFiltersProvider>{children}</PoolsFiltersProvider>
        </Suspense>
      </section>
    </main>
  )
}
