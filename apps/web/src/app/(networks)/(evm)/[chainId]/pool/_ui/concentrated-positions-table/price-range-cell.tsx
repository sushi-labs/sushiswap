'use client'

import { Button, FormattedNumber } from '@sushiswap/ui'
import type { Row } from '@tanstack/react-table'
import { type ReactNode, useState } from 'react'
import { Bound } from 'src/lib/constants'
import {
  formatTickPrice,
  getPriceOrderingFromPositionForUI,
} from 'src/lib/functions'
import { usePriceInverter } from 'src/lib/hooks/use-price-inverter'
import { useIsTickAtLimit } from 'src/lib/pool/v3'
import type { ConcentratedLiquidityPositionWithV3Pool } from 'src/lib/wagmi/hooks/positions/types'
import {
  getPositionPriceRange,
  PositionPriceRangeTrack,
} from '../position-price-range-track'

export function PriceRangeCell({
  original,
}: Row<ConcentratedLiquidityPositionWithV3Pool>): ReactNode {
  const [manuallyInverted, setManuallyInverted] = useState(false)
  const { fee, liquidity, pool, tickLower, tickUpper } = original
  const { tickCurrent, token0, token1 } = pool
  const validRange = tickLower < tickUpper
  const pricesFromPosition = getPriceOrderingFromPositionForUI(
    validRange ? original.position.position : undefined,
  )

  const { priceLower, priceUpper, base } = usePriceInverter({
    ...pricesFromPosition,
    invert: manuallyInverted,
  })

  const inverted = base?.isSame(token1)
  const currencyQuote = inverted ? token0 : token1
  const currencyBase = inverted ? token1 : token0
  const currentPrice = inverted ? pool.token1Price : pool.token0Price
  const tickAtLimit = useIsTickAtLimit(fee, tickLower, tickUpper)
  const isFullRange = tickAtLimit[Bound.LOWER] && tickAtLimit[Bound.UPPER]
  const displayTickAtLimit = inverted
    ? {
        [Bound.LOWER]: tickAtLimit[Bound.UPPER],
        [Bound.UPPER]: tickAtLimit[Bound.LOWER],
      }
    : tickAtLimit

  const range = getPositionPriceRange({
    tickCurrent,
    tickLower,
    tickUpper,
    inverted,
    isFullRange,
  })
  const isClosed = liquidity === 0n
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
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setManuallyInverted((prev) => !prev)
      }}
    >
      <span className="sr-only">Invert price quote. {status}. </span>
      <span className="text-sm font-semibold tabular-nums text-primary">
        {validRange ? (
          <>
            <FormattedNumber
              number={formatTickPrice({
                price: priceLower,
                atLimit: displayTickAtLimit,
                direction: Bound.LOWER,
              })}
            />{' '}
            –{' '}
            <FormattedNumber
              number={formatTickPrice({
                price: priceUpper,
                atLimit: displayTickAtLimit,
                direction: Bound.UPPER,
              })}
            />{' '}
            {currencyQuote.symbol}
          </>
        ) : (
          '—'
        )}
      </span>
      <span className="flex max-w-full flex-wrap items-center gap-x-3 gap-y-1 md:flex-nowrap">
        <PositionPriceRangeTrack range={range} isClosed={isClosed} size="sm" />
        <span className="text-xs font-normal tabular-nums text-muted-foreground md:whitespace-nowrap">
          Current: <FormattedNumber number={currentPrice.toSignificant(6)} />{' '}
          {currencyQuote.symbol} per {currencyBase.symbol}
        </span>
      </span>
    </Button>
  )
}
