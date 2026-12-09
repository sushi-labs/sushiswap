'use client'
import { evmCurrencyFromToken } from 'src/lib/currency-from-chain-id'
import { formatUsd } from '../../../_lib/format'
import { AddressLink } from '../../../_ui/address-link'
import { PoolBadges } from '../../../_ui/pool-badges'
import { TokenIdentity } from '../../../_ui/token-identity'
import { UsdPrice } from '../../../_ui/usd-price'
import {
  usePoolDetails,
  usePoolMarket,
  usePoolPrices,
} from '../pool-data-provider'
import { PoolHeaderLayout } from './pool-header-layout'

export function PoolHeader() {
  const { chainId, definition, base } = usePoolDetails()
  const { tokens, windows, tvlUsd, isError } = usePoolMarket()
  const fees = windows.find(({ interval }) => interval === 'ONE_DAY')

  return (
    <PoolHeaderLayout
      identity={
        <TokenIdentity
          size="lg"
          shape="square"
          currency={evmCurrencyFromToken(chainId, base)}
          meta={
            <>
              <PoolBadges pool={definition} />
              <AddressLink
                chainId={chainId}
                address={base.address}
                kind="token"
                copyable
              />
            </>
          }
        />
      }
      marketCap={formatUsd(tokens.base.marketCapUsd)}
      price={<HeaderPrice />}
      liquidity={formatUsd(tvlUsd)}
      fees={formatUsd(fees?.feesUsd)}
      delayed={isError}
    />
  )
}

function HeaderPrice() {
  const { basePriceUsd } = usePoolPrices()
  return <UsdPrice value={basePriceUsd} />
}
