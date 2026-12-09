import { FormattedNumber } from '@sushiswap/ui'
import { formatPrice } from '../_lib/format'

// FormattedNumber condenses only past four leading fractional zeros, and below
// that threshold falls back to a formatter that drops digits, so it handles
// just the prices it condenses.
const CONDENSE_BELOW = 0.00001
const SIGNIFICANT_DIGITS = 4

/** USD unit price; tiny prices condense their zeros, e.g. `$0.0₅1474`. */
export function UsdPrice({ value }: { value: number | null | undefined }) {
  if (value == null || !Number.isFinite(value) || value <= 0)
    return formatPrice(value)
  if (value >= CONDENSE_BELOW) return formatPrice(value)
  return (
    <span title={`$${value}`}>
      $
      <FormattedNumber number={value.toPrecision(SIGNIFICANT_DIGITS)} />
    </span>
  )
}
