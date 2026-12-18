import type { ReactElement } from 'react'
import { FiatCurrencyProvider } from 'src/lib/fiat-currency/fiat-currency-context'
import { PortfolioOverview } from './_ui/portfolio-overview'

export default function PortfolioPage(): ReactElement {
  return (
    <FiatCurrencyProvider>
      <PortfolioOverview />
    </FiatCurrencyProvider>
  )
}
