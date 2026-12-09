import { Bound } from 'src/lib/constants'
import { getDisplayedRange, getTickLimits } from 'src/lib/pool/cl'
import {
  type SushiSwapV4Pool,
  sushiSwapV4TickToPrice,
} from 'src/lib/pool/v4/sdk'
import {
  getPositionPriceRange,
  type PositionPriceRange,
} from '~evm/[chainId]/pool/_ui/position-price-range-track'

interface PriceBound {
  value?: number
  displayValue: string
}

interface V4PositionRange {
  baseSymbol: string
  quoteSymbol: string
  currentPrice: number
  lower: PriceBound
  upper: PriceBound
  range: PositionPriceRange
}

export function getV4PositionRange(
  pool: SushiSwapV4Pool,
  tickLower: number,
  tickUpper: number,
  invert: boolean,
): V4PositionRange {
  const { currency0, currency1, tickSpacing, tickCurrent } = pool
  const limits = getTickLimits(tickSpacing)
  const ticksAtLimit = {
    [Bound.LOWER]: tickLower === limits[Bound.LOWER],
    [Bound.UPPER]: tickUpper === limits[Bound.UPPER],
  }
  const { minPrice, maxPrice, minAtLimit, maxAtLimit } = getDisplayedRange(
    {
      [Bound.LOWER]: sushiSwapV4TickToPrice(currency0, currency1, tickLower),
      [Bound.UPPER]: sushiSwapV4TickToPrice(currency0, currency1, tickUpper),
    },
    ticksAtLimit,
    invert,
  )

  return {
    baseSymbol: (invert ? currency1 : currency0).symbol,
    quoteSymbol: (invert ? currency0 : currency1).symbol,
    currentPrice: (invert
      ? pool.currency1Price
      : pool.currency0Price
    ).toNumber(),
    lower: {
      value: minAtLimit ? undefined : minPrice?.toNumber(),
      displayValue: minAtLimit ? '0' : (minPrice?.toSignificant(6) ?? '—'),
    },
    upper: {
      value: maxAtLimit ? undefined : maxPrice?.toNumber(),
      displayValue: maxAtLimit ? '∞' : (maxPrice?.toSignificant(6) ?? '—'),
    },
    range: getPositionPriceRange({
      tickCurrent,
      tickLower,
      tickUpper,
      inverted: invert,
      isFullRange: minAtLimit && maxAtLimit,
    }),
  }
}
