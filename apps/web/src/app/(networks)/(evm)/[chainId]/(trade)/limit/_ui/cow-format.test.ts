import { USDC } from 'sushi/evm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  formatCowDate,
  formatCowExpiry,
  formatCowRelativeTime,
  formatCowTimestamp,
  formatCowTokenAmount,
  getCowFillProgress,
} from './cow-format'

const now = 1_800_000_000

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(now * 1000)
})
afterEach(() => {
  vi.useRealTimers()
})

it.each([
  [604_800 - 5, 'in 7d'],
  [2_592_000 - 5, 'in 30d'],
  [31_536_000 - 5, 'in 1y'],
  [20 * 86_400, 'in 20d'],
  [2 * 3_600 + 10, 'in 2h'],
  [5 * 60, 'in 5m'],
  [-3 * 86_400, '3d ago'],
])('formats %is from now as %s', (offset, expected) => {
  expect(formatCowRelativeTime(now + offset)).toBe(expected)
})

it('shows a placeholder instead of throwing on an unparseable date', () => {
  expect(formatCowDate('not a date')).toBe('—')
  expect(formatCowTimestamp('')).toBe('—')
  expect(formatCowDate('2027-01-05T12:00:00Z')).toBe('Jan 5')
})

it('pads short order amounts without rounding away small fills', () => {
  expect(formatCowTokenAmount(USDC[1], 500_000n, 2)).toBe('0.50 USDC')
  expect(formatCowTokenAmount(USDC[1], 1n, 2)).toBe('0.000001 USDC')
  expect(formatCowTokenAmount(USDC[1], 500_000n)).toBe('0.5 USDC')
})

it.each([
  [604_800 - 5, '6d 23h'],
  [2 * 3_600 + 5 * 60, '2h 5m'],
  [60, '1m'],
  [59, '<1m'],
  [0, 'Expired'],
  [Number.NaN, '—'],
])('shows the remaining order lifetime for %is as %s', (offset, expected) => {
  expect(formatCowExpiry(now + offset)).toBe(expected)
})

it.each([
  [0n, 0n, 0],
  [1n, 1n, 0],
  [4n * 10n ** 17n, 4n * 10n ** 17n, 40],
  [10n ** 18n + 1n, 10n ** 18n, 100],
] as const)(
  'reports fill progress for %s units before fees',
  (executed, filled, percent) => {
    const total = 10n ** 18n
    expect(
      getCowFillProgress({
        sellAmount: total.toString(),
        executedSellAmountBeforeFees: executed.toString(),
      }),
    ).toEqual({ filled, remaining: total - filled, percent })
  },
)
