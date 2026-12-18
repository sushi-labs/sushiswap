import { formatUSD } from 'sushi'
import type { FiatRate } from './fiat-rates'

export type FiatFormatter = (
  amountUSD: number | null | undefined,
  kind?: 'price',
) => string

export function createFiatFormatter(rate?: FiatRate): FiatFormatter {
  const currency = rate?.quote ?? 'USD'
  const options = { style: 'currency', currency } as const
  const formatter = new Intl.NumberFormat('en-US', options)
  const minorUnit =
    10 ** -(formatter.resolvedOptions().maximumFractionDigits ?? 2)
  const smallPrice = new Intl.NumberFormat('en-US', {
    ...options,
    maximumSignificantDigits: 4,
  })

  return function formatFiat(amountUSD, kind) {
    if (amountUSD == null) return '—'
    const value = amountUSD * (rate?.rate ?? 1)
    if (!Number.isFinite(value)) return '—'
    if (kind === 'price' && value > 0 && value < minorUnit) {
      return rate ? smallPrice.format(value) : formatUSD(value)
    }
    return formatter.format(value)
  }
}
