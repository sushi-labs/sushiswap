'use client'

import { type ReactNode, useState } from 'react'
import { Bound } from 'src/lib/constants'
import {
  formatTickPrice,
  getPriceOrderingFromPositionForUI,
} from 'src/lib/functions'
import { usePriceInverter } from 'src/lib/hooks/use-price-inverter'
import { useIsTickAtLimit } from 'src/lib/pool/v3'
import type { ConcentratedLiquidityPositionWithV3Pool } from 'src/lib/wagmi/hooks/positions/types'
import { getPositionPriceRange } from '../position-price-range-track'
import { PositionRangeCell } from './position-range-cell'

export function PriceRangeCell({
  position,
}: {
  position: ConcentratedLiquidityPositionWithV3Pool
}): ReactNode {
  const [manuallyInverted, setManuallyInverted] = useState(false)
  const { fee, liquidity, pool, tickLower, tickUpper } = position
  const { tickCurrent, token0, token1 } = pool
  const validRange = tickLower < tickUpper
  const pricesFromPosition = getPriceOrderingFromPositionForUI(
    validRange ? position.position.position : undefined,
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
  return (
    <PositionRangeCell
      range={range}
      isClosed={liquidity === 0n}
      lower={
        validRange
          ? formatTickPrice({
              price: priceLower,
              atLimit: displayTickAtLimit,
              direction: Bound.LOWER,
            })
          : undefined
      }
      upper={
        validRange
          ? formatTickPrice({
              price: priceUpper,
              atLimit: displayTickAtLimit,
              direction: Bound.UPPER,
            })
          : undefined
      }
      current={currentPrice.toSignificant(6)}
      baseSymbol={currencyBase.symbol}
      quoteSymbol={currencyQuote.symbol}
      onInvert={() => setManuallyInverted((previous) => !previous)}
    />
  )
}
