import { Currency, classNames } from '@sushiswap/ui'
import type { ReactNode } from 'react'
import type { EvmCurrency } from 'sushi/evm'

const sizes = {
  sm: { icon: 32, symbol: 'text-sm', name: 'text-xs' },
  lg: { icon: 40, symbol: 'text-lg', name: 'text-sm' },
} as const

/** Token icon with its symbol, name and an optional line of metadata. */
export function TokenIdentity({
  currency,
  meta,
  size = 'sm',
  shape = 'circle',
  className,
}: {
  currency: EvmCurrency
  meta?: ReactNode
  size?: keyof typeof sizes
  /** Square art suits a token's own page; lists keep the app's round icons. */
  shape?: 'circle' | 'square'
  className?: string
}) {
  const style = sizes[size]
  return (
    <div className={classNames('flex min-w-0 items-center gap-3', className)}>
      <div
        className={classNames(
          'shrink-0',
          shape === 'square' && 'overflow-hidden rounded-lg',
        )}
      >
        <Currency.Icon
          shape={shape}
          currency={currency}
          width={style.icon}
          height={style.icon}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex min-w-0 items-baseline gap-2">
          <span
            className={classNames(
              'shrink-0 font-semibold text-primary',
              style.symbol,
            )}
          >
            {currency.symbol}
          </span>
          <span
            className={classNames('truncate text-muted-foreground', style.name)}
          >
            {currency.name}
          </span>
        </div>
        {meta ? (
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            {meta}
          </div>
        ) : null}
      </div>
    </div>
  )
}
