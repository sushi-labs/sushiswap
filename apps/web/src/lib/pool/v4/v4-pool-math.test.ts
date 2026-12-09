import { SushiSwapV4Pool, SushiSwapV4Position } from 'src/lib/pool/v4/sdk'
import { Percent } from 'sushi'
import { EvmChainId, EvmToken, TickMath } from 'sushi/evm'
import { describe, expect, it } from 'vitest'
import {
  getV4MintMaxAmounts,
  getV4TickBitmapWords,
  getV4TickWordRange,
  getV4TickWordRangeBounds,
} from './v4-pool-math'

describe('getV4TickBitmapWords', () => {
  it('covers every word between the min and max tick', () => {
    const words = getV4TickBitmapWords(10)

    expect(words).toHaveLength(694)
    expect(words[0]).toBe(-347)
    expect(words.at(-1)).toBe(346)
  })

  it('shrinks with wider tick spacing', () => {
    expect(getV4TickBitmapWords(60)).toHaveLength(116)
    expect(getV4TickBitmapWords(200)).toHaveLength(36)
  })

  it('caps the range editor at eleven words and floors negative ticks', () => {
    const words = getV4TickWordRange(1, -1)

    expect(words).toEqual([-6, 4])
    expect(getV4TickWordRange(1, -256)).toEqual(words)
    expect(getV4TickWordRange(1, -257)).toEqual([-7, 3])
    expect(getV4TickBitmapWords(1, words)).toHaveLength(11)
    expect(getV4TickWordRangeBounds(1, words)).toEqual([-1536, 1280])
  })

  it('clips the range at both protocol tick limits', () => {
    const first = getV4TickWordRange(1, TickMath.MIN_TICK)
    const last = getV4TickWordRange(1, TickMath.MAX_TICK)

    expect(getV4TickBitmapWords(1, first)).toHaveLength(6)
    expect(getV4TickBitmapWords(1, last)).toHaveLength(6)
    expect(getV4TickWordRangeBounds(1, first)[0]).toBe(TickMath.MIN_TICK)
    expect(getV4TickWordRangeBounds(1, last)[1]).toBe(TickMath.MAX_TICK)
  })
})

describe('getV4MintMaxAmounts', () => {
  const currency0 = new EvmToken({
    chainId: EvmChainId.ETHEREUM,
    address: '0x0000000000000000000000000000000000000001',
    decimals: 18,
    symbol: 'AAA',
    name: 'Token A',
  })
  const currency1 = new EvmToken({
    chainId: EvmChainId.ETHEREUM,
    address: '0x0000000000000000000000000000000000000002',
    decimals: 6,
    symbol: 'BBB',
    name: 'Token B',
  })
  const tickCurrent = -200000
  const pool = new SushiSwapV4Pool({
    currencyA: currency0,
    currencyB: currency1,
    fee: 500,
    tickSpacing: 10,
    poolManager: '0x0000000000000000000000000000000000000003',
    sqrtRatioX96: TickMath.getSqrtRatioAtTick(tickCurrent),
    liquidity: 0n,
    tickCurrent,
  })
  const slippage = new Percent({ numerator: 5, denominator: 1000 })

  it('gives no maximum to the currency a single-sided range takes none of', () => {
    // One spacing above the price, where the slippage-adjusted price is in range
    const position = SushiSwapV4Position.fromAmounts({
      pool,
      tickLower: tickCurrent + 10,
      tickUpper: tickCurrent + 1000,
      amount0: 10n ** 18n,
      amount1: 0n,
      useFullPrecision: true,
    })
    const [max0, max1] = getV4MintMaxAmounts(position, slippage)
    expect(max0.amount).toBeGreaterThan(0n)
    expect(max1.amount).toBe(0n)
  })
})
