'use client'

import type { TokensResponse } from '@sushiswap/graph-client/data-api/queries'
import { Currency, classNames, SkeletonText } from '@sushiswap/ui'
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
import { LandingCard } from './landing-card'

const chainId = EvmChainId.ETHEREUM
const chainKey = getEvmChainById(chainId).key
const featuredTokens = [
  {
    name: 'Ethereum',
    accent: '[--token-color:#627eea]',
    currency: EvmNative.fromChainId(chainId),
  },
  {
    name: 'USD Coin',
    accent: '[--token-color:#2775ca]',
    currency: USDC[chainId],
  },
  {
    name: 'Wrapped Bitcoin',
    accent: '[--token-color:#f7931a]',
    currency: WBTC[chainId],
  },
  {
    name: 'Sushi',
    accent: '[--token-color:#fa52a0]',
    currency: SUSHI[chainId],
  },
].map((featured) => ({ ...featured, token: featured.currency.wrap() }))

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
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:items-start lg:gap-4">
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
  featured: { name, currency, token, accent },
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
      <LandingCard
        href={`/${chainKey}/token/${token.address}`}
        prefetch={false}
        className={classNames(
          'p-3 [container-type:inline-size] xs:p-6 lg:p-4 xl:p-6',
          'before:bg-[radial-gradient(60%_90%_at_top_left,color-mix(in_srgb,var(--token-color)_28%,transparent),transparent)]',
          accent,
        )}
      >
        <div className="mb-11 flex flex-wrap items-start justify-between gap-y-1 [@media(scripting:none)]:hidden">
          <div
            aria-hidden="true"
            className="size-12 shrink-0 rounded-full shadow-[0_6px_20px_color-mix(in_srgb,var(--token-color)_45%,transparent)]"
          >
            <Currency.Icon currency={currency} width={48} height={48} />
          </div>
          {!isPending && change !== undefined && (
            <span
              className={classNames(
                'rounded-full px-1.5 py-1 text-xs font-medium leading-4 xs:text-[13px] xl:px-2.5',
                change > 0.00001
                  ? 'bg-[#17bc0b]/[0.12] text-green-700 dark:text-[#17bc0b] black:text-[#17bc0b]'
                  : change < 0
                    ? 'bg-[#de0606]/[0.12] text-red-700 dark:text-[#de0606] black:text-[#de0606]'
                    : 'bg-neutral-400/[0.12] text-muted-foreground dark:text-neutral-400',
              )}
            >
              <span className="sr-only">24-hour change </span>
              {changeFormatter.format(change)}
            </span>
          )}
        </div>
        <div className="mb-1 text-sm leading-[17px] text-muted-foreground dark:text-neutral-400">
          {name}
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
          <span className="block text-[clamp(1rem,17cqi,1.625rem)] font-medium leading-[1.2] tracking-[-0.02em] text-primary">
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
        )}
      </LandingCard>
    </li>
  )
}
