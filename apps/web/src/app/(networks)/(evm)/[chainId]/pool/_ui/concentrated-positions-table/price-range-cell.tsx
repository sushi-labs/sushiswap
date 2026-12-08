'use client'

import { Button, classNames, FormattedNumber } from '@sushiswap/ui'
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

const RANGE_INSET_PERCENT = 100 / 6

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
  const displayTickAtLimit = inverted
    ? {
        [Bound.LOWER]: tickAtLimit[Bound.UPPER],
        [Bound.UPPER]: tickAtLimit[Bound.LOWER],
      }
    : tickAtLimit

  const inRange = tickCurrent >= tickLower && tickCurrent < tickUpper
  const status = !validRange
    ? { label: 'Invalid range', color: 'bg-red' }
    : liquidity === 0n
      ? { label: 'Closed position', color: 'bg-muted-foreground' }
      : inRange
        ? { label: 'In range', color: 'bg-green' }
        : { label: 'Out of range', color: 'bg-yellow' }

  let markerPosition = 50
  if (inRange) {
    const tickProgress = (tickCurrent - tickLower) / (tickUpper - tickLower)
    const priceProgress = inverted ? 1 - tickProgress : tickProgress
    markerPosition =
      RANGE_INSET_PERCENT + priceProgress * (100 - 2 * RANGE_INSET_PERCENT)
  } else if (validRange) {
    const belowRange = inverted
      ? tickCurrent >= tickUpper
      : tickCurrent < tickLower
    markerPosition = belowRange ? 4 : 96
  }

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
      <span className="sr-only">Invert price quote. {status.label}. </span>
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
        <span
          aria-hidden="true"
          className="relative h-1 w-28 max-w-full shrink-0 rounded-full bg-muted"
        >
          {validRange && (
            <span
              className={classNames(
                'absolute inset-y-0 rounded-full opacity-30',
                status.color,
              )}
              style={{ insetInline: `${RANGE_INSET_PERCENT}%` }}
            />
          )}
          <span
            className={classNames(
              'absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background',
              status.color,
            )}
            style={{ left: `${markerPosition}%` }}
          />
        </span>
        <span className="text-xs font-normal tabular-nums text-muted-foreground md:whitespace-nowrap">
          Current: <FormattedNumber number={currentPrice.toSignificant(6)} />{' '}
          {currencyQuote.symbol} per {currencyBase.symbol}
        </span>
      </span>
    </Button>
  )
}
