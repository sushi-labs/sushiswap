import type { Metadata } from 'next'
import type { ReactElement, ReactNode } from 'react'
import { SUPPORTED_NETWORKS } from 'src/config'
import { Header } from '../[chainId]/header'

export const metadata: Metadata = {
  title: 'Portfolio',
  description: 'Track your portfolio value, holdings, and activity on Sushi.',
}

export default function PortfolioLayout({
  children,
}: {
  children: ReactNode
}): ReactElement {
  return (
    <>
      <Header networks={SUPPORTED_NETWORKS} />
      <main className="flex-1">{children}</main>
    </>
  )
}
