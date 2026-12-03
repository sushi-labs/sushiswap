import { Container } from '@sushiswap/ui'
import type { Metadata } from 'next'
import { LiquidityHero } from '~stellar/_common/ui/pools/liquidity-hero'
import { Providers } from './providers'

export const metadata: Metadata = {
  title: 'Pools',
  description: 'Explore SushiSwap pools on Stellar.',
}

export default function ExplorePoolsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <main className="flex h-full flex-1 flex-col">
      <Container maxWidth="7xl" className="px-4 pt-7 md:pt-10 mb-6">
        <LiquidityHero activePage="explore" />
      </Container>
      <section className="flex flex-1 flex-col">
        <Providers>{children}</Providers>
      </section>
    </main>
  )
}
