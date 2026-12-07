import type { PortfolioWalletToken } from '@sushiswap/graph-client/data-api'
import type { getPortfolioTokenCurrency } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/get-portfolio-token-currency'

export type PortfolioHoldingCurrency = NonNullable<
  ReturnType<typeof getPortfolioTokenCurrency>
>

export interface PortfolioHolding {
  id: string
  token: PortfolioWalletToken
  currency: PortfolioHoldingCurrency | undefined
  swapHref: string | undefined
}
