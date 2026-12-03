import { Container } from '@sushiswap/ui'
import { type ReactNode, Suspense } from 'react'
import { PoolsFiltersProvider } from 'src/app/(networks)/_ui/pools-filters-provider'
import { Hero } from './hero'
import Loading from './loading'

export default function PositionsLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex h-full flex-1 flex-col">
      <Container maxWidth="7xl" className="px-4 pt-7 md:pt-10 mb-6">
        <Hero />
      </Container>
      <section className="flex flex-1 flex-col">
        <Suspense fallback={<Loading />}>
          <PoolsFiltersProvider>{children}</PoolsFiltersProvider>
        </Suspense>
      </section>
    </main>
  )
}
