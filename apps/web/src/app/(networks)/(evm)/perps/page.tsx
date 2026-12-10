import type { Metadata } from 'next'
import { PerpsPage } from './_ui/perps-page'

export const metadata: Metadata = {
  title: 'Perpetual Futures Trading',
  description:
    'Trade perpetual futures on Sushi, powered by Hyperliquid. Explore markets, view live charts, and manage orders and leveraged positions.',
}

export default function PerpetualsPage() {
  return (
    <main className="bg-perps-background">
      <h1 className="sr-only">Perpetual Futures Trading</h1>
      <PerpsPage />
    </main>
  )
}
