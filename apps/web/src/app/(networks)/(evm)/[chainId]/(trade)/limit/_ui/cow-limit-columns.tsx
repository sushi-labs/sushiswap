'use client'

import { OrderStatus } from '@cowprotocol/cow-sdk'
import { ChevronRightIcon } from '@heroicons/react/24/outline'
import { Currency, classNames, IconButton, SkeletonText } from '@sushiswap/ui'
import type { ColumnDef } from '@tanstack/react-table'
import { getOrderPrice } from 'src/lib/swap/cow/amounts'
import type { CowLimitChainId } from 'src/lib/swap/cow/chains'
import { isCowOrderOpen } from 'src/lib/swap/cow/order'
import type { CowOrder } from 'src/lib/swap/cow/schema'
import {
  formatCowDate,
  formatCowRelativeTime,
  formatCowTimestamp,
  formatCowTokenAmount,
} from './cow-format'
import { useCowTokens } from './use-cow-tokens'

const STATUS: Record<OrderStatus, { label: string; className: string }> = {
  [OrderStatus.PRESIGNATURE_PENDING]: {
    label: 'Awaiting authorization',
    className: 'bg-yellow/20 text-yellow',
  },
  [OrderStatus.OPEN]: { label: 'Open', className: 'bg-blue/20 text-blue' },
  [OrderStatus.FULFILLED]: {
    label: 'Filled',
    className: 'bg-green/20 text-green',
  },
  [OrderStatus.CANCELLED]: {
    label: 'Cancelled',
    className: 'bg-yellow/20 text-yellow',
  },
  [OrderStatus.EXPIRED]: {
    label: 'Expired',
    className: 'bg-muted text-muted-foreground',
  },
}

export function CowOrderStatus({
  order,
}: {
  order: CowOrder
}): React.JSX.Element {
  const status = STATUS[order.status]
  const filled = Number(
    (BigInt(order.executedSellAmountBeforeFees) * 100n) /
      BigInt(order.sellAmount),
  )

  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={classNames(
          'rounded-full px-2 py-0.5 text-[10px] font-medium',
          status.className,
        )}
      >
        {status.label}
      </span>
      {isCowOrderOpen(order) && filled > 0 && (
        <span className="text-xs text-muted-foreground">{filled}% filled</span>
      )}
    </div>
  )
}

function OrderPairCell({
  chainId,
  order,
}: {
  chainId: CowLimitChainId
  order: CowOrder
}): React.JSX.Element {
  const { sell, buy } = useCowTokens(chainId, order.sellToken, order.buyToken)

  if (!sell || !buy) return <SkeletonText fontSize="sm" />

  return (
    <div className="flex min-w-0 flex-col gap-1 md:flex-row md:items-center md:gap-3">
      <Currency.IconList iconWidth={24} iconHeight={24}>
        <Currency.Icon currency={sell} disableLink />
        <Currency.Icon currency={buy} disableLink />
      </Currency.IconList>
      <div className="flex min-w-0 flex-col whitespace-nowrap">
        <span>{formatCowTokenAmount(sell, order.sellAmount)}</span>
        <span className="text-xs text-muted-foreground">
          → {formatCowTokenAmount(buy, order.buyAmount)}
        </span>
      </div>
    </div>
  )
}

function LimitPriceCell({
  chainId,
  order,
}: {
  chainId: CowLimitChainId
  order: CowOrder
}): React.JSX.Element {
  const { sell, buy } = useCowTokens(chainId, order.sellToken, order.buyToken)

  if (!sell || !buy) return <SkeletonText fontSize="sm" />

  return (
    <div className="flex min-w-0 flex-col whitespace-nowrap">
      <span>
        {getOrderPrice(order, sell, buy).toSignificant(6)} {buy.symbol}
      </span>
      <span className="text-xs text-muted-foreground">per {sell.symbol}</span>
    </div>
  )
}

function OrderDetailsButton({
  chainId,
  order,
  onSelect,
}: {
  chainId: CowLimitChainId
  order: CowOrder
  onSelect(order: CowOrder): void
}): React.JSX.Element {
  const { sell, buy } = useCowTokens(chainId, order.sellToken, order.buyToken)
  const pair = sell && buy ? ` ${sell.symbol} → ${buy.symbol}` : ''

  return (
    <IconButton
      icon={ChevronRightIcon}
      name={`View order details${pair} (${STATUS[order.status].label})`}
      variant="ghost"
      size="sm"
      onClick={() => onSelect(order)}
    />
  )
}

export function getCowLimitColumns({
  chainId,
  showOpen,
  onSelect,
}: {
  chainId: CowLimitChainId
  showOpen: boolean
  onSelect(order: CowOrder): void
}): ColumnDef<CowOrder>[] {
  return [
    {
      id: 'order',
      header: 'Order',
      size: 180,
      cell: ({ row }) => (
        <OrderPairCell chainId={chainId} order={row.original} />
      ),
      meta: { body: { skeleton: <SkeletonText fontSize="sm" /> } },
    },
    {
      id: 'price',
      header: 'Limit price',
      size: 136,
      cell: ({ row }) => (
        <LimitPriceCell chainId={chainId} order={row.original} />
      ),
      meta: { body: { skeleton: <SkeletonText fontSize="sm" /> } },
    },
    {
      id: 'status',
      header: 'Status',
      size: 136,
      cell: ({ row }) => <CowOrderStatus order={row.original} />,
      meta: { body: { skeleton: <SkeletonText fontSize="sm" /> } },
    },
    {
      id: 'time',
      header: showOpen ? 'Expires' : 'Placed',
      size: 110,
      cell: ({ row: { original: order } }) => (
        <span
          title={formatCowTimestamp(
            showOpen ? order.validTo : order.creationDate,
          )}
        >
          {showOpen
            ? formatCowRelativeTime(order.validTo)
            : formatCowDate(order.creationDate)}
        </span>
      ),
      meta: { body: { skeleton: <SkeletonText fontSize="sm" /> } },
    },
    {
      id: 'details',
      header: 'Details',
      size: 72,
      cell: ({ row }) => (
        <OrderDetailsButton
          chainId={chainId}
          order={row.original}
          onSelect={onSelect}
        />
      ),
    },
  ]
}
