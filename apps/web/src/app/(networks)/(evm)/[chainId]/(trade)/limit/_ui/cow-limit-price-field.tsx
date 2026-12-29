'use client'

import { ArrowsUpDownIcon } from '@heroicons/react/24/outline'
import {
  Button,
  Currency,
  IconButton,
  Message,
  TextField,
  Toggle,
} from '@sushiswap/ui'
import { formatPriceDifference } from 'src/lib/swap/cow/amounts'
import type { CowLimitChainId } from 'src/lib/swap/cow/chains'
import { getCowErrorMessage } from 'src/lib/swap/cow/errors'
import { formatUSD } from 'sushi'
import { useDerivedStateSimpleSwap } from '../../swap/_ui/derivedstate-simple-swap-provider'
import type { CowLimitPricing } from './use-cow-limit-price'

export function CowLimitPriceField({
  pricing,
}: {
  pricing: CowLimitPricing
}): React.JSX.Element {
  const {
    state: { token0, token1 },
  } = useDerivedStateSimpleSwap<CowLimitChainId>()

  const {
    price,
    inverted,
    preset,
    marketPrice,
    marketSource,
    limitPriceUsd,
    quote,
    belowMarket,
    priceDifference,
    setPrice,
    useMarket,
    invertPrice,
  } = pricing

  const [base, quoteToken] = inverted ? [token1, token0] : [token0, token1]
  const displayedMarketPrice = inverted ? marketPrice?.invert() : marketPrice
  const marketUnavailable = !marketPrice
  const usdEstimate = marketSource === 'usd'

  return (
    <>
      <div className="relative flex flex-col gap-1.5 rounded-2xl border border-field bg-muted px-4 pb-3 pt-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-1.5 pr-7">
          <label
            htmlFor="cow-limit-price"
            className="flex min-w-0 items-center gap-1 whitespace-nowrap text-xs text-muted-foreground"
          >
            {base ? (
              <>
                When 1
                <Currency.Icon currency={base} width={14} height={14} />
                <span
                  className="truncate font-medium text-primary"
                  title={base.symbol}
                >
                  {base.symbol}
                </span>
                is worth
              </>
            ) : (
              'When you select a pair'
            )}
          </label>
          <span
            className="text-xs text-muted-foreground"
            title={
              usdEstimate
                ? 'Estimated from USD prices; enter an amount for a CoW quote'
                : undefined
            }
          >
            Market{usdEstimate ? ' ≈' : ':'}{' '}
            {displayedMarketPrice
              ? displayedMarketPrice.toSignificant(6)
              : quote.isFetching
                ? 'Loading…'
                : '—'}
          </span>
          <IconButton
            icon={ArrowsUpDownIcon}
            variant="ghost"
            size="sm"
            className="absolute right-1 top-1 text-muted-foreground transition-transform hover:rotate-180 hover:text-primary"
            name="Invert price"
            title="Invert price"
            disabled={!base || !quoteToken}
            onClick={invertPrice}
          />
        </div>
        <div className="flex items-center gap-2">
          <TextField
            id="cow-limit-price"
            aria-label={`Limit price (${quoteToken?.symbol ?? 'buy token'} per ${base?.symbol ?? 'sell token'})`}
            type="number"
            variant="naked"
            inputMode="decimal"
            value={price}
            title={price}
            onValueChange={setPrice}
            disabled={!base || !quoteToken}
            className="!h-12 !p-0 tabular-nums"
            wrapperClassName="min-w-0 flex-1 [container-type:inline-size]"
            // Allow about two thirds of an em per digit, down to 16px.
            style={{
              fontSize: `clamp(1rem, ${150 / Math.max(price.length, 4)}cqi, 2.5rem)`,
            }}
          />
          {quoteToken && (
            <div className="flex max-w-[45%] items-center gap-2 text-lg font-medium">
              <Currency.Icon currency={quoteToken} width={28} height={28} />
              <span className="truncate" title={quoteToken.symbol}>
                {quoteToken.symbol}
              </span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap gap-1"
            role="group"
            aria-label="Price relative to market"
          >
            {([0, 5, 10, 20] as const).map((percentage) => (
              <Toggle
                key={percentage}
                type="button"
                variant="outline"
                size="xs"
                className="min-w-11 !px-2 text-muted-foreground data-[state=on]:!bg-control"
                pressed={preset === percentage}
                disabled={marketUnavailable}
                title={
                  percentage
                    ? `Follow the market, ${percentage}% ${inverted ? 'below' : 'above'}`
                    : 'Follow the market price'
                }
                onClick={() => useMarket(percentage)}
              >
                {percentage
                  ? `${inverted ? '−' : '+'}${percentage}%`
                  : 'Market'}
              </Toggle>
            ))}
          </div>
          {(limitPriceUsd !== undefined || priceDifference !== undefined) && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              {limitPriceUsd !== undefined && (
                <span>≈ {formatUSD(limitPriceUsd)}</span>
              )}
              {priceDifference !== undefined && (
                <span className={belowMarket ? 'text-red' : 'text-green'}>
                  {formatPriceDifference(priceDifference)} vs{' '}
                  {usdEstimate ? 'USD prices' : 'market'}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
      {quote.isError && (
        <Message variant="destructive" size="sm" role="alert">
          {getCowErrorMessage(quote.error)}{' '}
          <Button variant="link" size="xs" onClick={() => void quote.refetch()}>
            Retry
          </Button>
        </Message>
      )}
      {belowMarket && (
        <Message variant="warning" size="sm">
          {usdEstimate
            ? 'This limit is below the USD market estimate and may fill immediately.'
            : 'This limit may fill immediately because the market already offers a better rate.'}
        </Message>
      )}
    </>
  )
}
