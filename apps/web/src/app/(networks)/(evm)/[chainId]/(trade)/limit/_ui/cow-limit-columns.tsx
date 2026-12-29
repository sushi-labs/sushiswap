'use client'

import { OrderStatus } from '@cowprotocol/cow-sdk'
import { ChevronRightIcon } from '@heroicons/react/24/outline'
import {
  Badge,
  Button,
  Currency,
  classNames,
  IconButton,
  Progress,
  SkeletonBox,
  SkeletonCircle,
  SkeletonText,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import type { ColumnDef } from '@tanstack/react-table'
import { getOrderPrice } from 'src/lib/swap/cow/amounts'
import type { CowLimitChainId } from 'src/lib/swap/cow/chains'
import { isCowOrderOpen } from 'src/lib/swap/cow/order'
import type { CowOrder } from 'src/lib/swap/cow/schema'
import { getEvmChainById } from 'sushi/evm'
import {
  formatCowDate,
  formatCowExpiry,
  formatCowTimestamp,
  formatCowTokenAmount,
  getCowFillProgress,
} from './cow-format'
import type { CowOrderRow } from './use-cow-orders'
import { useCowTokens } from './use-cow-tokens'

export interface CowOrderSelection {
  chainId: CowLimitChainId
  uid: CowOrder['uid']
  action: 'details' | 'cancel'
}

interface OrderCellProps {
  order: CowOrderRow
}

interface OrderActionsProps {
  disabled: boolean
  onSelect(selection: CowOrderSelection): void
}

const priceFormatter = new Intl.NumberFormat('en-US', {
  maximumSignificantDigits: 6,
})

interface OrderStatusDisplay {
  label: string
  color: string
  badgeBackground: string
}

const STATUS: Record<OrderStatus | 'partiallyFilled', OrderStatusDisplay> = {
  [OrderStatus.PRESIGNATURE_PENDING]: {
    label: 'Awaiting authorization',
    color: 'text-yellow',
    badgeBackground: 'bg-yellow/20',
  },
  [OrderStatus.OPEN]: {
    label: 'Open',
    color: 'text-blue',
    badgeBackground: 'bg-blue/20',
  },
  partiallyFilled: {
    label: 'Partially filled',
    color: 'text-yellow',
    badgeBackground: 'bg-yellow/20',
  },
  [OrderStatus.FULFILLED]: {
    label: 'Filled',
    color: 'text-green',
    badgeBackground: 'bg-green/20',
  },
  [OrderStatus.CANCELLED]: {
    label: 'Cancelled',
    color: 'text-red',
    badgeBackground: 'bg-red/20',
  },
  [OrderStatus.EXPIRED]: {
    label: 'Expired',
    color: 'text-muted-foreground',
    badgeBackground: 'bg-muted',
  },
}

function getDisplayStatus(
  order: CowOrder,
): OrderStatusDisplay & { percent: number } {
  const { filled, remaining, percent } = getCowFillProgress(order)
  const status =
    order.status === OrderStatus.OPEN && filled > 0n && remaining > 0n
      ? 'partiallyFilled'
      : order.status
  return { ...STATUS[status], percent }
}

export function CowOrderStatus({
  order,
}: {
  order: CowOrder
}): React.JSX.Element {
  const status = getDisplayStatus(order)

  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={classNames(
          'rounded-full px-2 py-0.5 text-[10px] font-medium',
          status.color,
          status.badgeBackground,
        )}
      >
        {status.label}
      </span>
      {isCowOrderOpen(order) && status.percent > 0 && (
        <span className="text-xs text-muted-foreground">
          {status.percent}% filled
        </span>
      )}
    </div>
  )
}

const pairIconsSkeleton = (
  <div className="flex -space-x-2.5">
    <SkeletonCircle radius={36} />
    <SkeletonCircle radius={36} />
  </div>
)

const pairAmountsSkeleton = (
  <>
    <SkeletonText fontSize="sm" className="max-w-28" />
    <SkeletonBox className="my-0.5 h-3 w-20" />
  </>
)

function OrderPairSkeleton(): React.JSX.Element {
  return (
    <div className="flex items-start gap-3 md:min-w-44">
      {pairIconsSkeleton}
      <div className="flex flex-1 flex-col gap-1">
        {pairAmountsSkeleton}
        <SkeletonBox className="my-0.5 h-3 w-14" />
      </div>
    </div>
  )
}

function LimitPriceSkeleton(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-1 md:min-w-24 md:items-end">
      <SkeletonBox className="my-0.5 h-4 w-16" />
      <SkeletonBox className="my-0.5 h-3 w-24" />
    </div>
  )
}

function FillProgressSkeleton(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-1 md:min-w-32">
      <SkeletonBox className="my-0.5 h-3 w-24" />
      <div className="flex h-5 items-center gap-2">
        <SkeletonBox className="h-1.5 flex-1" />
        <SkeletonBox className="h-3 w-8" />
      </div>
      <SkeletonBox className="my-0.5 h-3 w-32" />
    </div>
  )
}

function OrderPairCell({ order }: OrderCellProps): React.JSX.Element {
  const { chainId } = order
  const status = getDisplayStatus(order)
  const { sell, buy } = useCowTokens(chainId, order.sellToken, order.buyToken)

  return (
    <div className="flex items-start gap-3 md:min-w-44">
      {sell && buy ? (
        <Badge
          position="bottom-right"
          className="!-bottom-1 !-right-1 !z-[11] rounded-full border-2 border-background bg-background"
          badgeContent={
            <NetworkIcon
              chainId={chainId}
              role="img"
              aria-label={getEvmChainById(chainId).name}
              width={14}
              height={14}
            />
          }
        >
          <Currency.IconList iconWidth={32} iconHeight={32}>
            <Currency.Icon currency={sell} disableLink />
            <Currency.Icon currency={buy} disableLink />
          </Currency.IconList>
        </Badge>
      ) : (
        pairIconsSkeleton
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted-foreground [overflow-wrap:anywhere]">
        {sell && buy ? (
          <>
            <span className="text-sm font-semibold text-primary">
              {sell.symbol} → {buy.symbol}
            </span>
            <span>Sell {formatCowTokenAmount(sell, order.sellAmount, 2)}</span>
          </>
        ) : (
          pairAmountsSkeleton
        )}
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={classNames(
              'size-2 shrink-0 rounded-full bg-current',
              status.color,
            )}
          />
          {status.label}
        </span>
      </div>
    </div>
  )
}

function LimitPriceCell({ order }: OrderCellProps): React.JSX.Element {
  const { sell, buy } = useCowTokens(
    order.chainId,
    order.sellToken,
    order.buyToken,
  )

  if (!sell || !buy) return <LimitPriceSkeleton />
  const price = getOrderPrice(order, sell, buy).toSignificant(6)

  return (
    <div className="flex flex-col gap-1 [overflow-wrap:anywhere] md:min-w-24 md:text-right">
      <span className="font-semibold">
        {priceFormatter.format(Number(price))}
      </span>{' '}
      <span className="text-xs text-muted-foreground">
        {buy.symbol} per {sell.symbol}
      </span>
    </div>
  )
}

function FillProgressCell({ order }: OrderCellProps): React.JSX.Element {
  const { sell } = useCowTokens(order.chainId, order.sellToken, order.buyToken)
  if (!sell) return <FillProgressSkeleton />

  const { filled, remaining, percent } = getCowFillProgress(order)
  const percentage = filled > 0n && !percent ? '<1%' : `${percent}%`

  return (
    <div className="flex flex-col gap-1 text-xs [overflow-wrap:anywhere] md:min-w-32">
      <span>{formatCowTokenAmount(sell, filled, 2)} filled</span>
      <div className="flex items-center gap-2">
        <Progress
          value={percent}
          aria-label="Fill progress"
          aria-valuenow={percent}
          aria-valuetext={percentage}
          className="!h-1.5 flex-1 !bg-accent [&>div]:rounded-full [&>div]:!bg-green"
        />
        <span className="min-w-8 text-sm font-semibold tabular-nums">
          {percentage}
        </span>
      </div>
      <span className="text-muted-foreground">
        {formatCowTokenAmount(sell, remaining, 2)}{' '}
        {isCowOrderOpen(order) ? 'remaining' : 'unfilled'}
      </span>
    </div>
  )
}

function OrderActionsCell({
  order,
  disabled,
  onSelect,
}: OrderCellProps & OrderActionsProps): React.JSX.Element {
  const { chainId, uid } = order
  const network = getEvmChainById(chainId).name
  const { sell, buy } = useCowTokens(chainId, order.sellToken, order.buyToken)
  const pair = sell && buy ? ` ${sell.symbol} → ${buy.symbol}` : ''

  return (
    <div className="flex items-center justify-end gap-1">
      {isCowOrderOpen(order) && (
        <Button
          variant="outline"
          className="!text-xs max-md:flex-1"
          disabled={disabled}
          aria-label={`Cancel order${pair} on ${network}`}
          onClick={() => onSelect({ chainId, uid, action: 'cancel' })}
        >
          Cancel order
        </Button>
      )}
      <IconButton
        icon={ChevronRightIcon}
        name={`View order details${pair} on ${network} (${getDisplayStatus(order).label})`}
        variant="ghost"
        size="sm"
        onClick={() => onSelect({ chainId, uid, action: 'details' })}
      />
    </div>
  )
}

export function getCowLimitColumns({
  showOpen,
  disabled,
  onSelect,
}: {
  showOpen: boolean
} & OrderActionsProps): ColumnDef<CowOrderRow>[] {
  return [
    {
      id: 'order',
      header: 'Order',
      size: 218,
      cell: ({ row }) => <OrderPairCell order={row.original} />,
      meta: {
        body: { className: '!pl-0 !pr-2', skeleton: <OrderPairSkeleton /> },
      },
    },
    {
      id: 'price',
      header: 'Limit price',
      size: 126,
      cell: ({ row }) => <LimitPriceCell order={row.original} />,
      meta: {
        header: { className: 'text-right' },
        body: {
          className: '!pl-0 !align-top',
          skeleton: <LimitPriceSkeleton />,
        },
      },
    },
    {
      id: 'progress',
      header: 'Fill progress',
      size: 196,
      cell: ({ row }) => <FillProgressCell order={row.original} />,
      meta: { body: { skeleton: <FillProgressSkeleton /> } },
    },
    {
      id: 'time',
      header: showOpen ? 'Expires' : 'Placed',
      size: showOpen ? 90 : 110,
      cell: ({ row: { original: order } }) => (
        <span
          className="whitespace-nowrap"
          title={formatCowTimestamp(
            showOpen ? order.validTo : order.creationDate,
          )}
        >
          {showOpen
            ? formatCowExpiry(order.validTo)
            : formatCowDate(order.creationDate)}
        </span>
      ),
      meta: {
        body: { skeleton: <SkeletonText fontSize="sm" className="max-w-14" /> },
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      size: showOpen ? 152 : 52,
      meta: {
        header: { className: 'sr-only' },
        body: {
          className: '!pr-0',
          skeleton: (
            <div className="flex items-center justify-end gap-1">
              {showOpen && (
                <SkeletonBox className="h-10 !rounded-full max-md:flex-1 md:w-[108px]" />
              )}
              <div className="grid size-9 place-items-center">
                <SkeletonCircle radius={16} />
              </div>
            </div>
          ),
        },
      },
      cell: ({ row }) => (
        <OrderActionsCell
          order={row.original}
          disabled={disabled}
          onSelect={onSelect}
        />
      ),
    },
  ]
}
