import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'SushiSwap on Stellar',
  description:
    'SushiSwap is a community-driven decentralized exchange (DEX) for traders and liquidity providers.',
}

export default function SwapLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <main className="lg:p-4 mt-8 lg:mt-16 mb-[86px] max-md:root-scrollbar-gutter-auto">
      {children}
    </main>
  )
}
