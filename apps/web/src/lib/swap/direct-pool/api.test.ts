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

  it('rejects unsupported chains and invalid quote parameters', () => {
    expect(
      directPoolQuoteInputSchema.safeParse({
        chainId: EvmChainId.ETHEREUM,
        deployment: 'sushiswap-v3',
        poolAddress,
        tokenIn,
        tokenOut,
        amount: '100000000000000000',
        feeTier: 10_000,
      }).success,
    ).toBe(false)
    expect(
      directPoolQuoteInputSchema.safeParse({
        chainId: EvmChainId.ROBINHOOD,
        deployment: 'sushiswap-v3',
        poolAddress,
        tokenIn: 'not-an-address',
        tokenOut,
        amount: 'not-an-amount',
        feeTier: 2 ** 24,
      }).success,
    ).toBe(false)
  })

  it.each([undefined, 'sushi', 'sushiswap-v2', 'uniswap-v4'])(
    'rejects unsupported or missing deployment %s',
    (deployment) => {
      expect(
        directPoolQuoteInputSchema.safeParse({
          chainId: EvmChainId.ARC,
          deployment,
          poolAddress,
          tokenIn,
          tokenOut,
          amount: '100000000000000000',
          feeTier: 10_000,
        }).success,
      ).toBe(false)
    },
  )

  it.each([undefined, 'not-an-address'])(
    'rejects a missing or invalid pool address %s',
    (poolAddress) => {
      expect(
        directPoolQuoteInputSchema.safeParse({
          chainId: EvmChainId.ROBINHOOD,
          deployment: 'sushiswap-v3',
          poolAddress,
          tokenIn,
          tokenOut,
          amount: '100000000000000000',
          feeTier: 10_000,
        }).success,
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
