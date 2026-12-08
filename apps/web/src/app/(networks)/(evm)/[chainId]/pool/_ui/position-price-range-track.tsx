import { classNames } from '@sushiswap/ui'
import type { ReactElement } from 'react'

const RANGE_INSET_PERCENT = 100 / 6

export interface PositionPriceRange {
  status: 'in-range' | 'below-range' | 'above-range' | 'invalid'
  markerPosition: number
  bandInset: number
}

export function getPositionPriceRange({
  tickCurrent,
  tickLower,
  tickUpper,
  inverted,
  isFullRange,
}: {
  tickCurrent: number
  tickLower: number
  tickUpper: number
  inverted?: boolean
  isFullRange?: boolean
}): PositionPriceRange {
  const bandInset = isFullRange ? 0 : RANGE_INSET_PERCENT
  const validRange = tickLower < tickUpper
  if (!validRange) return { status: 'invalid', markerPosition: 50, bandInset }

  if (tickCurrent >= tickLower && tickCurrent < tickUpper) {
    // Tick space keeps wide price ratios readable and mirrors with the quote.
    const tickProgress = (tickCurrent - tickLower) / (tickUpper - tickLower)
    const priceProgress = inverted ? 1 - tickProgress : tickProgress
    return {
      status: 'in-range',
      markerPosition: bandInset + priceProgress * (100 - 2 * bandInset),
      bandInset,
    }
  }

  const belowRange = inverted
    ? tickCurrent >= tickUpper
    : tickCurrent < tickLower
  const edgeInset = isFullRange ? 0 : 4
  return {
    status: belowRange ? 'below-range' : 'above-range',
    markerPosition: belowRange ? edgeInset : 100 - edgeInset,
    bandInset,
  }
}

export function PositionPriceRangeTrack({
  range,
  isClosed,
  size = 'default',
}: {
  range: PositionPriceRange
  isClosed?: boolean
  size?: 'sm' | 'default'
}): ReactElement {
  const { status, markerPosition, bandInset } = range
  const color =
    status === 'invalid'
      ? 'bg-red'
      : isClosed
        ? 'bg-muted-foreground'
        : status === 'in-range'
          ? 'bg-green'
          : 'bg-yellow'

  return (
    <span
      aria-hidden="true"
      className={classNames(
        'relative block rounded-full bg-muted',
        size === 'sm' ? 'h-1 w-28 max-w-full shrink-0' : 'mx-2 my-1 h-2',
      )}
    >
      {status !== 'invalid' && (
        <span
          className={classNames(
            'absolute inset-y-0 rounded-full opacity-30',
            color,
          )}
          style={{ insetInline: `${bandInset}%` }}
        />
      )}
      <span
        className={classNames(
          'absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background',
          size === 'sm' ? 'size-3' : 'size-4',
          color,
        )}
        style={{ left: `${markerPosition}%` }}
      />
    </span>
  )
}
