import { Currency, SkeletonText } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { formatUSD } from 'sushi'
import type { StellarToken } from 'sushi/stellar'

interface LiquidityItemProps {
  isLoading: boolean
  token: StellarToken
  amount: string
  usdAmount?: string
}

export function LiquidityItem({
  isLoading,
  token,
  amount,
  usdAmount,
}: LiquidityItemProps): ReactElement {
  return (
    <div className="flex items-center gap-3">
      <Currency.Icon disableLink currency={token} width={36} height={36} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold" title={token.symbol}>
          {token.symbol}
        </div>
        {isLoading ? (
          <SkeletonText className="max-w-24" />
        ) : (
          <div
            className="truncate text-sm text-muted-foreground"
            title={amount}
          >
            {amount}
          </div>
        )}
      </div>
      {usdAmount !== undefined &&
        (isLoading ? (
          <SkeletonText className="w-16 shrink-0" />
        ) : (
          <span className="shrink-0 text-right text-sm font-medium">
            {formatUSD(Number(usdAmount))}
          </span>
        ))}
    </div>
  )
}
