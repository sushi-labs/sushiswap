import { EllipsisHorizontalIcon } from '@heroicons/react/24/outline'
import type { PortfolioWalletToken } from '@sushiswap/graph-client/data-api'
import {
  Badge,
  Currency,
  classNames,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  FormattedNumber,
  IconButton,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { useFiatCurrency } from 'src/lib/fiat-currency/fiat-currency-context'
import { formatPercent, getChainById } from 'sushi'
import { formatUnits } from 'viem'
import type { PortfolioHolding, PortfolioHoldingCurrency } from './types'

export function PortfolioTokenLabel({
  holding: { currency, swapHref, token },
  showBalance = false,
}: {
  holding: PortfolioHolding
  showBalance?: boolean
}): ReactElement {
  const className = 'flex min-w-0 flex-1 items-center gap-3'
  const content = (
    <>
      {currency && (
        <div className="shrink-0">
          <Badge
            position="bottom-right"
            className="!-bottom-1 !-right-1 rounded-full border-2 border-background bg-background lg:border-secondary lg:bg-secondary"
            badgeContent={
              <NetworkIcon
                chainId={token.chainId}
                role="img"
                aria-label={getChainById(token.chainId).name}
                width={14}
                height={14}
              />
            }
          >
            <Currency.Icon
              currency={currency}
              width={36}
              height={36}
              disableLink
            />
          </Badge>
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-semibold" title={token.name}>
          {token.name}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {showBalance ? <PortfolioTokenAmount token={token} /> : token.symbol}
        </span>
      </div>
    </>
  )

  if (!swapHref) return <div className={className}>{content}</div>

  return (
    <Link
      href={swapHref}
      prefetch={false}
      aria-label={`Swap ${token.name} on ${getChainById(token.chainId).name}`}
      className={classNames(
        className,
        'after:absolute after:inset-0 after:z-10 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-pink',
      )}
    >
      {content}
    </Link>
  )
}

export function PortfolioTokenAmount({
  token,
}: {
  token: PortfolioWalletToken
}): ReactElement {
  return (
    <div className="whitespace-nowrap">
      <FormattedNumber
        number={formatUnits(BigInt(token.balance), token.decimals)}
      />{' '}
      {token.symbol}
    </div>
  )
}

export function PortfolioTokenValue({
  value,
  kind,
}: {
  value: number | null
  kind?: 'price'
}): ReactElement {
  const { formatFiat } = useFiatCurrency()
  return (
    <div
      className={classNames(
        'whitespace-nowrap',
        kind !== 'price' && 'font-semibold',
      )}
    >
      {formatFiat(value, kind)}
    </div>
  )
}

export function PortfolioTokenChange({
  change,
  showPeriod = false,
}: {
  change: number | null
  showPeriod?: boolean
}): ReactElement | null {
  if (change === null)
    return showPeriod ? null : <span className="text-muted-foreground">—</span>

  return (
    <div
      className={classNames(
        showPeriod && 'text-xs',
        change > 0
          ? 'text-green'
          : change < 0
            ? 'text-red'
            : 'text-muted-foreground',
      )}
    >
      {showPeriod && '24h '}
      {change > 0 ? '+' : ''}
      {formatPercent(change)}
    </div>
  )
}

export function PortfolioTokenActions({
  holding: { currency, swapHref, token },
  onSend,
}: {
  holding: PortfolioHolding
  onSend(currency: PortfolioHoldingCurrency): void
}): ReactElement | null {
  if (!currency) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          icon={EllipsisHorizontalIcon}
          name={`${token.symbol} actions`}
          variant="ghost"
          size="xs"
          className="relative z-20 shrink-0 text-muted-foreground"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onSend(currency)}>
          Send {token.symbol}
        </DropdownMenuItem>
        {swapHref && (
          <DropdownMenuItem asChild>
            <Link href={swapHref}>Swap {token.symbol}</Link>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
