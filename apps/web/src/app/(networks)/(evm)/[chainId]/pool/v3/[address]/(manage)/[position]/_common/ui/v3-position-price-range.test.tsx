import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import {
  getPositionPriceRange,
  PositionPriceRangeTrack,
} from '~evm/[chainId]/pool/_ui/position-price-range-track'
import { V3PositionPriceRange } from './v3-position-price-range'

const ticks = { tickLower: 10, tickUpper: 70 }

it.each([
  { tickCurrent: 5, status: 'below-range', position: 4, inverted: false },
  { tickCurrent: 10, status: 'in-range', position: 100 / 6, inverted: false },
  { tickCurrent: 25, status: 'in-range', position: 100 / 3, inverted: false },
  { tickCurrent: 70, status: 'above-range', position: 96, inverted: false },
  { tickCurrent: 5, status: 'above-range', position: 96, inverted: true },
  { tickCurrent: 10, status: 'in-range', position: 500 / 6, inverted: true },
  { tickCurrent: 25, status: 'in-range', position: 200 / 3, inverted: true },
  { tickCurrent: 70, status: 'below-range', position: 4, inverted: true },
] as const)(
  'places tick $tickCurrent at $position% with status $status (inverted: $inverted)',
  ({ tickCurrent, status, position, inverted }) => {
    const range = getPositionPriceRange({ ...ticks, tickCurrent, inverted })

    expect(range.status).toBe(status)
    expect(range.markerPosition).toBeCloseTo(position)
    expect(range.bandInset).toBeCloseTo(100 / 6)
  },
)

it.each([
  { tickCurrent: 5, direction: 'at or below the minimum', markerPosition: 4 },
  { tickCurrent: 70, direction: 'at or above the maximum', markerPosition: 96 },
])(
  'describes which side of the range the marker is on at tick $tickCurrent',
  ({ tickCurrent, direction, markerPosition }) => {
    const markup = renderToStaticMarkup(
      <V3PositionPriceRange
        range={getPositionPriceRange({ ...ticks, tickCurrent })}
      />,
    )

    expect(markup).toContain('Out of Range')
    expect(markup).toContain(`Current price is ${direction}.`)
    expect(markup).toContain(`style="left:${markerPosition}%"`)
  },
)

it.each([
  { inverted: false, markerPosition: 25 },
  { inverted: true, markerPosition: 75 },
])(
  'fills the entire track for a full-range position (inverted: $inverted)',
  ({ inverted, markerPosition }) => {
    const range = getPositionPriceRange({
      tickLower: -887220,
      tickUpper: 887220,
      tickCurrent: -443610,
      inverted,
      isFullRange: true,
    })
    const markup = renderToStaticMarkup(
      <V3PositionPriceRange
        lower={{ value: 0 }}
        upper={{ value: Number.POSITIVE_INFINITY }}
        currentPrice={30}
        range={range}
      />,
    )
    const compactMarkup = renderToStaticMarkup(
      <PositionPriceRangeTrack range={range} size="sm" />,
    )

    expect(markup).toContain('>0<')
    expect(markup).toContain('>∞<')
    expect(markup).toContain('In Range')
    expect(markup).toContain('style="inset-inline:0%"')
    expect(markup).toContain(`style="left:${markerPosition}%"`)
    expect(compactMarkup).toContain('style="inset-inline:0%"')
    expect(compactMarkup).toContain(`style="left:${markerPosition}%"`)
  },
)

it('retains historical bounds for a closed position without an active track', () => {
  const markup = renderToStaticMarkup(
    <V3PositionPriceRange
      baseSymbol="ETH"
      quoteSymbol="SUSHI"
      lower={{ value: 20, relativeChange: '-10%' }}
      upper={{ value: 60 }}
      currentPrice={30}
      range={getPositionPriceRange({ ...ticks, tickCurrent: 25 })}
      isClosed
    />,
  )

  expect(markup).toContain('Closed')
  expect(markup).toContain('SUSHI per ETH · -10%')
  expect(markup).not.toContain('style="left:')
})
