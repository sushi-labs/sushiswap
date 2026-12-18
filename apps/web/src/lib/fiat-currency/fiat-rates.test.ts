import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFiatFormatter } from './create-fiat-formatter'
import { type FiatRate, parseFiatRates } from './fiat-rates'

const eur: FiatRate = {
  base: 'USD',
  quote: 'EUR',
  rate: 0.8,
  date: '2026-12-14',
}

describe('parseFiatRates', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-18T00:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps recent USD quotes through holidays and skips invalid or non-fiat rows', () => {
    expect(
      parseFiatRates([
        eur,
        { ...eur, base: 'GBP' },
        { ...eur, date: '2026-12-13' },
        { ...eur, date: '2026-12-19' },
        { ...eur, date: 'invalid' },
        ...['USD', 'BTC', 'XAU', 'XDR'].map((quote) => ({ ...eur, quote })),
        ...[0, -1, Infinity, '0.8'].map((rate) => ({ ...eur, rate })),
      ]),
    ).toEqual([eur])
  })

  it('keeps only the latest valid quote for each currency', () => {
    const latest = { ...eur, rate: 0.85, date: '2026-12-17' }
    expect(parseFiatRates([eur, latest, eur])).toEqual([latest])
  })

  it('rejects malformed feeds and feeds with no current quotes', () => {
    expect(() => parseFiatRates({ rates: [eur] })).toThrow()
    expect(() => parseFiatRates([{ ...eur, date: '2026-12-13' }])).toThrow()
  })
})

describe('createFiatFormatter', () => {
  it('defaults to USD and distinguishes unavailable values from zero', () => {
    const format = createFiatFormatter()
    expect(format(0)).toBe('$0.00')
    expect(format(0.001, 'price')).toBe('$0.001')
    expect(format(null)).toBe('—')
    expect(format(undefined)).toBe('—')
    expect(format(Number.NaN)).toBe('—')
  })

  it('converts signed amounts and checks the price threshold after conversion', () => {
    const format = createFiatFormatter(eur)
    expect(format(-10)).toBe('-€8.00')
    expect(format(0.011, 'price')).toBe('€0.0088')
  })

  it('rounds yen to whole units while retaining fractional token prices', () => {
    const format = createFiatFormatter({ ...eur, quote: 'JPY', rate: 150 })
    expect(format(1.01)).toBe('¥152')
    expect(format(0.004, 'price')).toBe('¥0.6')
  })
})
