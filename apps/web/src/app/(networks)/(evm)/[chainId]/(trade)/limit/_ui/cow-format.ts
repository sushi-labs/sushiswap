import {
  format,
  formatDistanceToNowStrict,
  isThisYear,
  isValid,
} from 'date-fns'
import enUS from 'date-fns/locale/en-US'
import { getRemainingSellAmount } from 'src/lib/swap/cow/amounts'
import type { CowOrder } from 'src/lib/swap/cow/schema'
import { Amount } from 'sushi'
import type { EvmCurrency } from 'sushi/evm'

export function formatCowTokenAmount(
  currency: EvmCurrency,
  amount: bigint | string,
  minDecimals = 0,
): string {
  const [whole, fraction = ''] = new Amount(currency, amount)
    .toSignificant(6)
    .split('.')
  const decimals = fraction.padEnd(
    Math.min(minDecimals, currency.decimals),
    '0',
  )
  return `${whole}${decimals ? `.${decimals}` : ''} ${currency.symbol}`
}

export function getCowFillProgress(
  order: Pick<CowOrder, 'sellAmount' | 'executedSellAmountBeforeFees'>,
): { filled: bigint; remaining: bigint; percent: number } {
  const total = BigInt(order.sellAmount)
  const remaining = getRemainingSellAmount(order)
  const filled = total - remaining
  const percent = total > 0n ? Number((filled * 100n) / total) : 0
  return { filled, remaining, percent }
}

// Shown for a date the API returned in an unexpected format.
const INVALID_DATE = '—'

// CoW timestamps (`validTo`) are in seconds; `creationDate` is an ISO string.
function toDate(value: number | string): Date {
  return typeof value === 'number' ? new Date(value * 1000) : new Date(value)
}

// e.g. "Nov 18, 2026, 5:39 PM"
export function formatCowTimestamp(value: number | string): string {
  const date = toDate(value)
  return isValid(date) ? format(date, 'PPp') : INVALID_DATE
}

// e.g. "Nov 18", with the year when it is not this year.
export function formatCowDate(value: number | string): string {
  const date = toDate(value)
  if (!isValid(date)) return INVALID_DATE
  return format(date, isThisYear(date) ? 'MMM d' : 'MMM d, yyyy')
}

export function formatCowExpiry(validTo: number): string {
  if (!isValid(toDate(validTo))) return INVALID_DATE
  const seconds = validTo - Math.floor(Date.now() / 1000)
  if (seconds <= 0) return 'Expired'
  const hours = Math.floor(seconds / 3600)
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours) return `${hours}h ${minutes}m`
  return minutes ? `${minutes}m` : '<1m'
}

const COMPACT_UNITS: Record<string, string> = {
  xSeconds: 's',
  xMinutes: 'm',
  xHours: 'h',
  xDays: 'd',
  xMonths: 'mo',
  xYears: 'y',
}

// date-fns picks and rounds the unit; this only shortens its wording.
const compactLocale: Locale = {
  ...enUS,
  formatDistance: (token: string, count: number, options) => {
    const value = `${count}${COMPACT_UNITS[token] ?? ''}`
    if (!options?.addSuffix) return value
    return (options.comparison ?? 0) > 0 ? `in ${value}` : `${value} ago`
  },
}

// e.g. "in 7d" or "5m ago"
export function formatCowRelativeTime(seconds: number): string {
  const date = toDate(seconds)
  if (!isValid(date)) return INVALID_DATE
  return formatDistanceToNowStrict(date, {
    addSuffix: true,
    locale: compactLocale,
  })
}
