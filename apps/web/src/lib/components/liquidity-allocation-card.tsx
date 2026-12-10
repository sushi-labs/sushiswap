'use client'

import {
  Card,
  Currency,
  classNames,
  Separator,
  SkeletonCircle,
  SkeletonText,
} from '@sushiswap/ui'
import type { ReactElement } from 'react'
import {
  type AllocationCurrency,
  useAllocationAsset,
} from 'src/lib/hooks/use-allocation-asset'
import { type Amount, formatUSD } from 'sushi'

const totalFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
const balanceFormatter = new Intl.NumberFormat('en-US', {
  maximumSignificantDigits: 9,
})
const shareFormatter = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 1,
})

interface LiquidityAllocationCardProps {
  title: string
  amount0?: Amount<AllocationCurrency>
  amount1?: Amount<AllocationCurrency>
  valuesUSD?: readonly [number, number]
  totalUSD?: number | null
  isLoading?: boolean
  unwrap?: boolean
}

export function LiquidityAllocationCard({
  title,
  amount0,
  amount1,
  valuesUSD,
  totalUSD,
  isLoading = false,
  unwrap = true,
}: LiquidityAllocationCardProps): ReactElement {
  const first = useAllocationAsset({
    amount: amount0,
    valueUSD: valuesUSD?.[0],
    unwrap,
  })
  const second = useAllocationAsset({
    amount: amount1,
    valueUSD: valuesUSD?.[1],
    unwrap,
  })
  const allocationValue =
    first.value !== undefined && second.value !== undefined
      ? first.value + second.value
      : undefined
  const total = totalUSD === undefined ? allocationValue : totalUSD
  const isValueLoading = isLoading || first.isLoading || second.isLoading
  const showAllocation =
    !isValueLoading && allocationValue !== undefined && allocationValue > 0

  return (
    <Card
      variant="outline"
      className="min-w-0 p-5 text-primary"
      aria-busy={isValueLoading}
    >
      <h3 className="text-sm text-muted-foreground">{title}</h3>
      <div className="mt-2 break-words text-2xl font-medium sm:text-3xl">
        {isValueLoading && totalUSD === undefined ? (
          <SkeletonText fontSize="2xl" className="max-w-44" />
        ) : typeof total === 'number' && Number.isFinite(total) ? (
          totalFormatter.format(total)
        ) : (
          '—'
        )}
      </div>
      <div className="mb-2 mt-4 text-xs text-muted-foreground">
        Asset Allocation
      </div>
      <div
        aria-hidden="true"
        className={classNames(
          'flex h-2 gap-0.5 overflow-hidden rounded-sm',
          !showAllocation && 'bg-muted',
          isValueLoading && 'animate-pulse',
        )}
      >
        {showAllocation &&
          [first, second].map(({ currency, value, color }, index) =>
            currency && value ? (
              <div
                key={currency.id}
                className={classNames(
                  'rounded-full',
                  index === 0 ? 'bg-pink' : 'bg-blue',
                )}
                style={{
                  width: `${(value / allocationValue) * 100}%`,
                  backgroundColor: color,
                }}
              />
            ) : null,
          )}
      </div>
      {isLoading || amount0 || amount1 ? (
        <div className="mt-5">
          <AllocationRow
            asset={first}
            total={allocationValue}
            isLoading={isLoading}
          />
          <div className="-mx-3 my-4">
            <Separator />
          </div>
          <AllocationRow
            asset={second}
            total={allocationValue}
            isLoading={isLoading}
          />
        </div>
      ) : (
        <p className="mt-5 text-sm text-muted-foreground">
          Token balances unavailable
        </p>
      )}
    </Card>
  )
}

function AllocationRow({
  asset: { amount, currency, value, isLoading: isPriceLoading },
  total,
  isLoading,
}: {
  asset: ReturnType<typeof useAllocationAsset>
  total: number | undefined
  isLoading: boolean
}): ReactElement {
  const symbol = currency?.symbol

  return (
    <div className="flex items-center gap-3">
      {currency ? (
        <Currency.Icon currency={currency} width={36} height={36} />
      ) : isLoading ? (
        <SkeletonCircle radius={36} />
      ) : null}
      <div className="min-w-0 flex-1">
        {isLoading ? (
          <>
            <SkeletonText className="max-w-12" />
            <SkeletonText fontSize="sm" className="max-w-28" />
          </>
        ) : (
          <>
            <div className="truncate font-semibold" title={symbol}>
              {symbol ?? '—'}
            </div>
            <div
              className="truncate text-sm text-muted-foreground"
              title={amount && `${amount.toString()} ${symbol ?? ''}`}
            >
              {amount
                ? balanceFormatter.format(Number(amount.toString()))
                : '—'}{' '}
              {symbol}
            </div>
          </>
        )}
      </div>
      <div className="shrink-0 text-right">
        {isLoading || isPriceLoading ? (
          <div className="w-16">
            <SkeletonText align="right" />
            <SkeletonText fontSize="sm" align="right" className="max-w-8" />
          </div>
        ) : (
          <>
            <div className="font-medium">
              {value === undefined ? '—' : formatUSD(value)}
            </div>
            <div className="text-sm text-muted-foreground">
              {total && value !== undefined
                ? shareFormatter.format(value / total)
                : '—'}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
