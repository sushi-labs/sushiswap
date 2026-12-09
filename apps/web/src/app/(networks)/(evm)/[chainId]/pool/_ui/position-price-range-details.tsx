import {
  Chip,
  classNames,
  FormattedNumber,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SkeletonText,
} from '@sushiswap/ui'
import type { ReactElement } from 'react'
import {
  type PositionPriceRange,
  PositionPriceRangeTrack,
} from '~evm/[chainId]/pool/_ui/position-price-range-track'

interface PriceBound {
  value?: number
  displayValue?: string
  relativeChange?: string
}

const rangeStatuses = {
  'in-range': {
    label: 'In Range',
    variant: 'green',
    className: '!text-green-800 dark:!text-green-300 black:!text-green-300',
    dot: 'bg-green',
  },
  'out-of-range': {
    label: 'Out of Range',
    variant: 'muted',
    className:
      '!bg-yellow/10 !text-yellow-900 dark:!text-yellow black:!text-yellow',
    dot: 'bg-yellow',
  },
  invalid: {
    label: 'Invalid Range',
    variant: 'red',
    className: '!text-red-800 dark:!text-red-300 black:!text-red-300',
    dot: 'bg-red',
  },
  closed: {
    label: 'Closed',
    variant: 'muted',
    className: '!text-muted-foreground',
    dot: 'bg-muted-foreground',
  },
} as const

interface PriceRangeProps {
  baseSymbol?: string
  quoteSymbol?: string
  currentPrice?: number
  lower?: PriceBound
  upper?: PriceBound
  range?: PositionPriceRange
  isClosed?: boolean
  isLoading?: boolean
}

export function PositionPriceRangeDetails({
  baseSymbol,
  quoteSymbol,
  currentPrice,
  lower,
  upper,
  range,
  isClosed = false,
  isLoading = false,
}: PriceRangeProps): ReactElement {
  const units =
    baseSymbol && quoteSymbol ? `${quoteSymbol} per ${baseSymbol}` : undefined
  const rangeStatus = isClosed
    ? rangeStatuses.closed
    : range &&
      (range.status === 'in-range' || range.status === 'invalid'
        ? rangeStatuses[range.status]
        : rangeStatuses['out-of-range'])

  return (
    <div className="grid grid-cols-2 items-center gap-x-5 gap-y-4 [@container_(min-width:34rem)]:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)]">
      <PriceRangeBound
        label="Min price"
        bound={lower}
        units={units}
        allocationSymbol={isClosed ? undefined : baseSymbol}
        isLoading={isLoading}
      />
      <PriceRangeBound
        label="Max price"
        bound={upper}
        units={units}
        allocationSymbol={isClosed ? undefined : quoteSymbol}
        isLoading={isLoading}
        alignEnd
      />
      <div className="col-span-2 flex min-w-0 flex-col gap-3 [@container_(min-width:34rem)]:col-span-1 [@container_(min-width:34rem)]:col-start-2 [@container_(min-width:34rem)]:row-start-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {rangeStatus && (
            <Chip
              variant={rangeStatus.variant}
              className={classNames(
                '!rounded-full !py-1',
                rangeStatus.className,
              )}
            >
              <span className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={classNames(
                    'size-1.5 rounded-full',
                    rangeStatus.dot,
                  )}
                />
                {rangeStatus.label}
              </span>
            </Chip>
          )}
          <div className="ml-auto flex min-w-0 flex-wrap items-baseline justify-end gap-x-1.5 text-sm text-muted-foreground">
            Current
            {currentPrice !== undefined && Number.isFinite(currentPrice) ? (
              <span className="font-semibold uppercase tabular-nums text-primary">
                <FormattedNumber number={currentPrice} />
              </span>
            ) : isLoading ? (
              <div className="w-12">
                <SkeletonText fontSize="sm" />
              </div>
            ) : (
              <span>—</span>
            )}
          </div>
        </div>
        {range && !isClosed && range.status !== 'invalid' && (
          <>
            <PositionPriceRangeTrack range={range} />
            {range.status === 'below-range' && (
              <span className="sr-only">
                Current price is at or below the minimum.
              </span>
            )}
            {range.status === 'above-range' && (
              <span className="sr-only">
                Current price is at or above the maximum.
              </span>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function PriceRangeBound({
  label,
  bound,
  units,
  allocationSymbol,
  isLoading,
  alignEnd,
}: {
  label: string
  bound?: PriceBound
  units?: string
  allocationSymbol?: string
  isLoading: boolean
  alignEnd?: boolean
}): ReactElement {
  const value = bound?.displayValue ?? bound?.value
  const relativeChange = bound?.relativeChange

  return (
    <div
      className={classNames(
        'flex min-w-0 flex-col gap-1',
        alignEnd &&
          'items-end text-right [@container_(min-width:34rem)]:col-start-3',
      )}
    >
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-xl font-semibold uppercase tabular-nums text-primary">
        {value === undefined ? (
          isLoading ? (
            <div className="w-16">
              <SkeletonText fontSize="xl" />
            </div>
          ) : (
            '—'
          )
        ) : value === '0' || value === 0 ? (
          '0'
        ) : (
          <FormattedNumber number={value} />
        )}
      </div>
      {units && value !== undefined && (
        <div className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
          {units}
          {relativeChange && (
            <>
              {' · '}
              {allocationSymbol ? (
                <Popover>
                  <PopoverTrigger
                    type="button"
                    className="whitespace-nowrap rounded-sm underline decoration-dotted underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink focus-visible:ring-offset-2 ring-offset-background"
                    aria-label={`${relativeChange} from current price. About ${label.toLowerCase()}`}
                  >
                    {relativeChange}
                  </PopoverTrigger>
                  <PopoverContent
                    align={alignEnd ? 'end' : 'start'}
                    className="max-w-[calc(100vw-2rem)] text-sm"
                    aria-label={label}
                  >
                    At this price, your position will be 100% {allocationSymbol}
                    .
                  </PopoverContent>
                </Popover>
              ) : (
                relativeChange
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
