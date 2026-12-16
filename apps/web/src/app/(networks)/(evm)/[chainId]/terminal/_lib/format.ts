import { formatUnits } from 'viem'

type Value = number | null | undefined

const EMPTY = '—'

const compactUsdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 2,
})
const smallUsdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})
const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumSignificantDigits: 4,
})
const largePriceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})
const countFormatter = new Intl.NumberFormat('en-US')
const compactFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 2,
})
const amountFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
})
const smallAmountFormatter = new Intl.NumberFormat('en-US', {
  maximumSignificantDigits: 4,
})
const percentFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
})
const sharePercentFormatter = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 2,
})

function isFiniteValue(value: Value): value is number {
  return value != null && Number.isFinite(value)
}

/** Compact USD amount, e.g. `$43.2K`. */
export function formatUsd(value: Value): string {
  if (!isFiniteValue(value)) return EMPTY
  const magnitude = Math.abs(value)
  if (magnitude >= 1000) return compactUsdFormatter.format(value)
  if (magnitude >= 1 || magnitude === 0) return smallUsdFormatter.format(value)
  return priceFormatter.format(value)
}

/** Signed compact USD amount, e.g. `+$654.4`. */
export function formatSignedUsd(value: Value): string {
  if (!isFiniteValue(value)) return EMPTY
  return `${value > 0 ? '+' : ''}${formatUsd(value)}`
}

/** Unit price that keeps meaningful digits for sub-cent tokens, e.g. `$0.000116`. */
export function formatPrice(value: Value): string {
  if (!isFiniteValue(value)) return EMPTY
  return Math.abs(value) >= 1
    ? largePriceFormatter.format(value)
    : priceFormatter.format(value)
}

/** Signed percentage from a value already in percent units, e.g. `+12.4%`. */
export function formatPercentChange(value: Value): string {
  if (!isFiniteValue(value)) return EMPTY
  return `${percentFormatter.format(value)}%`
}

/** Share of a whole from a 0–1 ratio, e.g. `17.52%`. */
export function formatShare(value: Value): string {
  if (!isFiniteValue(value)) return EMPTY
  return sharePercentFormatter.format(value)
}

export function formatCount(value: Value): string {
  if (!isFiniteValue(value)) return EMPTY
  return countFormatter.format(value)
}

export function formatAmount(value: Value): string {
  if (!isFiniteValue(value)) return EMPTY
  const magnitude = Math.abs(value)
  if (magnitude >= 100_000) return compactFormatter.format(value)
  if (magnitude >= 1) return amountFormatter.format(value)
  return smallAmountFormatter.format(value)
}

/** Token amount from its raw integer representation. */
export function formatRawAmount(
  value: string | bigint,
  decimals: number,
): string {
  const raw = typeof value === 'bigint' ? value : BigInt(value)
  return formatAmount(Number(formatUnits(raw < 0n ? -raw : raw, decimals)))
}

export function formatAge(timestamp: number, now: number): string {
  const seconds = Math.max(0, Math.floor(now / 1000 - timestamp))
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86_400)}d ago`
}

const checkTimeFormatter = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

export function formatCheckTime(seconds: number): string {
  return `${checkTimeFormatter.format(seconds * 1000)} UTC`
}
