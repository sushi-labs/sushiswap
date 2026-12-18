import { EllipsisHorizontalIcon } from '@heroicons/react/20/solid'
import type { PortfolioActivityEvent } from '@sushiswap/graph-client/data-api'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  IconButton,
} from '@sushiswap/ui'
import { formatDistanceToNowStrict, fromUnixTime, isYesterday } from 'date-fns'
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  Coins,
  LockKeyhole,
  LockKeyholeOpen,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useFiatCurrency } from 'src/lib/fiat-currency/fiat-currency-context'
import { getChainById, isChainId } from 'sushi'
import { isEvmChainId, shortenHash } from 'sushi/evm'
import { isHash } from 'viem'

const ACTIVITY_DETAILS = {
  SWAP: { label: 'Swap', icon: ArrowDownUp },
  XSWAP: { label: 'Cross-chain swap', icon: ArrowDownUp },
  WRAP: { label: 'Wrap', icon: ArrowDownUp },
  UNWRAP: { label: 'Unwrap', icon: ArrowDownUp },
  SEND: { label: 'Sent', icon: ArrowUp },
  RECEIVE: { label: 'Received', icon: ArrowDown },
  LIQUIDITY_COLLECTION: { label: 'Liquidity collection', icon: Coins },
  LIQUIDITY_WITHDRAWAL: { label: 'Liquidity withdrawal', icon: ArrowDown },
  VAULT_DEPOSIT: { label: 'Vault deposit', icon: LockKeyhole },
  VAULT_WITHDRAWAL: { label: 'Vault withdrawal', icon: LockKeyholeOpen },
} satisfies Record<
  PortfolioActivityEvent['action'],
  { label: string; icon: typeof ArrowDown }
>

function getTokenLabels(tokens: PortfolioActivityEvent['sends']): string {
  return tokens
    .map(({ address, symbol }) => symbol?.trim() || shortenHash(address))
    .join(' + ')
}

function getActivityDescription(event: PortfolioActivityEvent): string {
  if (event.pair) return event.pair

  const sends = getTokenLabels(event.sends)
  const receives = getTokenLabels(event.receives)

  return [sends, receives].filter(Boolean).join(' → ')
}

function getTransactionUrl(
  chainId: number,
  hash: string | null,
): string | undefined {
  if (!hash || !isChainId(chainId) || !/^[a-z0-9]+$/i.test(hash)) return
  if (isEvmChainId(chainId) && !isHash(hash)) return

  return getChainById(chainId).getTransactionUrl(hash)
}

function ActivityActions({
  event,
}: {
  event: PortfolioActivityEvent
}): ReactNode {
  const fromUrl = getTransactionUrl(event.fromChainId, event.fromTxHash)
  const toUrl = getTransactionUrl(event.toChainId, event.toTxHash)

  if (!fromUrl && !toUrl) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          icon={EllipsisHorizontalIcon}
          name="Transaction actions"
          variant="ghost"
          size="xs"
          className="shrink-0 text-muted-foreground"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {fromUrl && (
          <DropdownMenuItem asChild>
            <a href={fromUrl} target="_blank" rel="noopener noreferrer">
              {event.action === 'XSWAP'
                ? 'View origin transaction'
                : 'View transaction'}
            </a>
          </DropdownMenuItem>
        )}
        {toUrl && toUrl !== fromUrl && (
          <DropdownMenuItem asChild>
            <a href={toUrl} target="_blank" rel="noopener noreferrer">
              View destination transaction
            </a>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function ActivityRow({
  event,
}: {
  event: PortfolioActivityEvent
}): ReactNode {
  const { currency, formatFiat } = useFiatCurrency()
  const { label, icon: Icon } = ACTIVITY_DETAILS[event.action]
  const description = getActivityDescription(event)
  const date = fromUnixTime(event.timestamp)

  return (
    <li className="flex min-h-14 items-center gap-2 py-2 sm:gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-primary">{label}</div>
        {description && (
          <div
            className="truncate text-xs text-muted-foreground"
            title={description}
          >
            {description}
          </div>
        )}
      </div>
      <div className="shrink-0 text-right tabular-nums">
        <div className="text-sm font-medium text-primary">
          {event.valueUSD === null ? (
            <>
              <span aria-hidden="true">—</span>
              <span className="sr-only">{currency} value unavailable</span>
            </>
          ) : (
            formatFiat(event.valueUSD)
          )}
        </div>
        <time
          dateTime={date.toISOString()}
          className="block text-xs text-muted-foreground"
        >
          {isYesterday(date)
            ? 'Yesterday'
            : formatDistanceToNowStrict(date, { addSuffix: true })}
        </time>
      </div>
      <ActivityActions event={event} />
    </li>
  )
}
