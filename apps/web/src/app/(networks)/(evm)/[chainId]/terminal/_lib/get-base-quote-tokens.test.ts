import { describe, expect, it } from 'vitest'
import { getBaseQuoteTokens } from './get-base-quote-tokens'

const pool = {
  token0: {
    address: '0x0000000000000000000000000000000000000001',
    name: 'Token Zero',
    symbol: 'ZERO',
    decimals: 18,
  },
  token1: {
    address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    name: 'Native Token',
    symbol: 'NATIVE',
    decimals: 18,
  },
  quoteToken: '0x0000000000000000000000000000000000000001',
} as const

describe('getBaseQuoteTokens', () => {
  it('uses the pool quote address to orient tokens and slot values', () => {
    const { base, quote, orientPair } = getBaseQuoteTokens(pool)
    expect({ base, quote }).toEqual({ base: pool.token1, quote: pool.token0 })
    expect(orientPair(0, null)).toEqual({ base: null, quote: 0 })
  })

  it('uses the quote override regardless of address casing', () => {
    const { base, quote, orientPair } = getBaseQuoteTokens(
      pool,
      '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
    )
    expect({ base, quote }).toEqual({ base: pool.token0, quote: pool.token1 })
    expect(orientPair(0, null)).toEqual({ base: 0, quote: null })
  })
})
