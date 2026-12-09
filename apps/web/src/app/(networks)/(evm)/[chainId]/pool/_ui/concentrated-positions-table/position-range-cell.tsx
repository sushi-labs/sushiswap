'use client'

import { Button, FormattedNumber } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import {
  type PositionPriceRange,
  PositionPriceRangeTrack,
} from '../position-price-range-track'

interface PositionRangeCellProps {
  range: PositionPriceRange
  isClosed: boolean
  lower?: string
  upper?: string
  current: string | number
  baseSymbol: string
  quoteSymbol: string
  onInvert: () => void
}

export function PositionRangeCell({
  range,
  isClosed,
  lower,
  upper,
  current,
  baseSymbol,
  quoteSymbol,
  onInvert,
}: PositionRangeCellProps): ReactElement {
  const status =
    range.status === 'invalid'
      ? 'Invalid range'
      : isClosed
        ? 'Closed position'
        : range.status === 'in-range'
          ? 'In range'
          : 'Out of range'

  return (
    <Button
      type="button"
      variant="blank"
      size={null}
      title="Invert price quote"
      className="max-w-full flex-col !items-start !gap-1 !whitespace-normal rounded-md text-left"
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onInvert()
      }}
    >
      <span className="sr-only">Invert price quote. {status}. </span>
      <span className="text-sm font-semibold tabular-nums text-primary">
        {lower !== undefined && upper !== undefined ? (
          <>
            <FormattedNumber number={lower} /> –{' '}
            <FormattedNumber number={upper} /> {quoteSymbol}
          </>
        ) : (
          '—'
        )}
      </span>
      <span className="flex max-w-full flex-wrap items-center gap-x-3 gap-y-1 md:flex-nowrap">
        <PositionPriceRangeTrack range={range} isClosed={isClosed} size="sm" />
        <span className="text-xs font-normal tabular-nums text-muted-foreground md:whitespace-nowrap">
          Current: <FormattedNumber number={current} /> {quoteSymbol} per{' '}
          {baseSymbol}
        </span>
      </span>
    </Button>
  )
}
