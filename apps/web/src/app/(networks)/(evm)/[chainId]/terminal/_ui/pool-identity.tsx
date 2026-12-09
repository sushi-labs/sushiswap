import { Currency } from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import type { EvmCurrency } from 'sushi/evm'

/** Overlapping pair icons with `BASE / QUOTE` and an optional metadata line. */
export function PoolIdentity({
  base,
  quote,
  meta,
}: {
  base: EvmCurrency
  quote: EvmCurrency
  meta?: ReactNode
}): ReactElement {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="shrink-0">
        <Currency.IconList iconWidth={28} iconHeight={28} outline="ring">
          <Currency.Icon currency={base} />
          <Currency.Icon currency={quote} />
        </Currency.IconList>
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-sm font-semibold text-primary">
          {base.symbol}
          <span className="font-normal text-muted-foreground">
            {' / '}
            {quote.symbol}
          </span>
        </span>
        {meta ? (
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            {meta}
          </div>
        ) : null}
      </div>
    </div>
  )
}
