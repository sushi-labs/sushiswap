import { EvmChainId } from 'sushi/evm'
import { describe, expect, it } from 'vitest'
import {
  directPoolQuoteInputSchema,
  directPoolQuoteResponseSchema,
  getDirectPoolQuoteUrl,
} from './api'

const tokenIn = '0x4200000000000000000000000000000000000006'
const tokenOut = '0x66175075f60c893456ee6a0237ed0f548a9023a2'
const poolAddress = '0x0da374e5fefb5ccbcabd2113bd7700232fc5b84f'

describe('direct pool quote API', () => {
  it.each([
    [EvmChainId.ROBINHOOD, 'sushiswap-v3'],
    [EvmChainId.ARC, 'uniswap-v3'],
  ] as const)(
    'accepts and builds a quote URL for chain %s and deployment %s',
    (chainId, deployment) => {
      const url = new URL(
        getDirectPoolQuoteUrl({
          chainId,
          pool: { deployment, address: poolAddress, feeTier: 10_000 },
          tokenIn,
          tokenOut,
          amount: '100000000000000000',
        }),
        'https://www.sushi.com',
      )

      expect(
        directPoolQuoteInputSchema.parse(Object.fromEntries(url.searchParams)),
      ).toMatchObject({
        chainId,
        pool: { deployment, address: poolAddress, feeTier: 10_000 },
      })
      expect(url.pathname).toBe('/api/direct-pool/quote')
      expect(Object.fromEntries(url.searchParams)).toEqual({
        chainId: chainId.toString(),
        deployment,
        poolAddress,
        tokenIn,
        tokenOut,
        amount: '100000000000000000',
        feeTier: '10000',
      })
    },
  )

  it.each([
    { chainId: EvmChainId.ETHEREUM },
    { tokenIn: 'not-an-address' },
    { amount: 'not-an-amount' },
    { amount: '0' },
    { amount: '-1' },
    { amount: String(2n ** 256n) },
    { feeTier: 2 ** 24 },
    { deployment: undefined },
    { deployment: 'sushi' },
    { deployment: 'sushiswap-v2' },
    { deployment: 'uniswap-v4' },
    { poolAddress: undefined },
    { poolAddress: 'not-an-address' },
  ])('rejects invalid quote parameters %j', (overrides) => {
    const input = {
      chainId: EvmChainId.ROBINHOOD,
      deployment: 'sushiswap-v3',
      poolAddress,
      tokenIn,
      tokenOut,
      amount: '100000000000000000',
      feeTier: 10_000,
      ...overrides,
    }
    expect(directPoolQuoteInputSchema.safeParse(input).success).toBe(false)
  })

  it.each(['-1', '1.2', String(2n ** 256n)])(
    'rejects invalid quote output %s',
    (amountOut) => {
      expect(
        directPoolQuoteResponseSchema.safeParse({ amountOut, gasEstimate: '1' })
          .success,
      ).toBe(false)
    },
  )

  it('accepts bigint quote fields encoded as decimal strings', () => {
    expect(
      directPoolQuoteResponseSchema.parse({
        amountOut: '123456789',
        gasEstimate: '98765',
      }),
    ).toEqual({
      amountOut: '123456789',
      gasEstimate: '98765',
    })
  })
})
