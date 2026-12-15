'use client'

import type { TokensResponse } from '@sushiswap/graph-client/data-api/queries'
import {
  Card,
  Currency,
  classNames,
  LinkInternal,
  SkeletonText,
} from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { useTokenPriceChart } from 'src/lib/hooks/api/use-token-price-chart'
import { useTokens } from 'src/lib/hooks/api/use-tokens'
import { formatUSD } from 'sushi'
import {
  EvmChainId,
  EvmNative,
  getEvmChainById,
  SUSHI,
  USDC,
  WBTC,
} from 'sushi/evm'

const chainId = EvmChainId.ETHEREUM
const chainKey = getEvmChainById(chainId).key
const featuredTokens = [
  { name: 'Ethereum', currency: EvmNative.fromChainId(chainId) },
  { name: 'USD Coin', currency: USDC[chainId] },
  { name: 'Wrapped Bitcoin', currency: WBTC[chainId] },
  { name: 'Sushi', currency: SUSHI[chainId] },
].map(({ name, currency }) => ({ name, currency, token: currency.wrap() }))

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
const changeFormatter = new Intl.NumberFormat('en-US', {
  style: 'percent',
  signDisplay: 'exceptZero',
  maximumFractionDigits: 2,
})

export function ExploreTokens(): ReactElement {
  const { data, isPending } = useTokens({ chainId })

  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {featuredTokens.map((featured) => (
        <FeaturedTokenCard
          key={featured.token.address}
          featured={featured}
          market={data?.data.find(({ token }) => token.isSame(featured.token))}
          marketPending={isPending}
        />
      ))}
    </ul>
  )
}

function FeaturedTokenCard({
  featured: { name, currency, token },
  market,
  marketPending,
}: {
  featured: (typeof featuredTokens)[number]
  market: TokensResponse['data'][number] | undefined
  marketPending: boolean
}): ReactElement {
  // The ranked Explore response can omit a featured token.
  const shouldFetchChart = !marketPending && !market
  const { data: candles, isPending: chartPending } = useTokenPriceChart(
    { chainId, address: token.address, duration: 'DAY' },
    shouldFetchChart,
  )
  const chartPrice = candles?.at(-1)?.close
  const openingPrice = candles?.[0]?.open
  const price = market?.price ?? chartPrice
  const chartChange =
    openingPrice !== undefined && openingPrice > 0 && chartPrice !== undefined
      ? (chartPrice - openingPrice) / openingPrice
      : undefined
  const change = market ? market.priceChangePercentage1d / 100 : chartChange
  const isPending = marketPending || (shouldFetchChart && chartPending)

  return (
    <li className="min-w-0">
      <LinkInternal
        href={`/${chainKey}/token/${token.address}`}
        prefetch={false}
        className="block h-full rounded-[20px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Card className="flex h-full min-h-[120px] flex-col justify-between gap-3 !rounded-[20px] p-5 transition-colors hover:bg-accent [@media(scripting:none)]:min-h-0">
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="shrink-0 [@media(scripting:none)]:hidden"
            >
              <Currency.Icon currency={currency} width={32} height={32} />
            </div>
            <div className="min-w-0">
              <div className="truncate text-[15px] font-medium leading-5 text-primary">
                {name}
              </div>
              <div className="text-xs text-muted-foreground">
                {currency.symbol}
              </div>
            </div>
          </div>
          {isPending ? (
            <div className="[@media(scripting:none)]:hidden">
              <SkeletonText
                fontSize="lg"
                className="max-w-24"
                aria-label="Loading price"
              />
            </div>
          ) : (
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="whitespace-nowrap text-[22px] leading-7 text-primary">
                {price === undefined ? (
                  <>
                    <span aria-hidden="true">—</span>
                    <span className="sr-only">Price unavailable</span>
                  </>
                ) : price > 0 && price < 0.01 ? (
                  formatUSD(price)
                ) : (
                  usdFormatter.format(price)
                )}
              </span>
              {change !== undefined && (
                <span
                  className={classNames(
                    'text-[13px] font-medium',
                    change > 0.00001
                      ? 'text-green'
                      : change < 0
                        ? 'text-red'
                        : 'text-muted-foreground',
                  )}
                >
                  <span className="sr-only">24-hour change </span>
                  {changeFormatter.format(change)}
                </span>
              )}
            </div>
          )}
        </Card>
      </LinkInternal>
    </li>
  )
}
