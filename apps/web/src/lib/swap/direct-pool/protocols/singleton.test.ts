import {
  type EvmAddress,
  EvmChainId,
  EvmNative,
  EvmToken,
  evmNativeAddress,
  getEvmCurrencyAddress,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_QUOTER,
  SUSHISWAP_V4_VAULT,
} from 'sushi/evm'
import {
  decodeFunctionData,
  encodeAbiParameters,
  getAddress,
  type Hex,
  keccak256,
  parseAbi,
  parseAbiParameters,
  sliceHex,
  zeroAddress,
} from 'viem'
import { describe, expect, it } from 'vitest'
import { directPoolQuoteInputSchema, getDirectPoolQuoteUrl } from '../api'
import { encodeDirectPoolSwap } from '../encode-swap'
import { resolveDirectPool } from '../resolve-pool'
import type { DirectPoolHint, SingletonPoolDescriptor } from '../types'
import {
  dynamicPoolFee,
  getSingletonKey,
  getSingletonQuoteParameters,
} from './singleton'

const chainId = EvmChainId.ROBINHOOD
const native = EvmNative.fromChainId(chainId)
const token = new EvmToken({
  chainId,
  address: '0x66175075f60c893456ee6a0237ed0f548a9023a2',
  decimals: 18,
  name: 'Token',
  symbol: 'TOKEN',
})
const uniswapManager = '0x8366a39cc670b4001a1121b8f6a443a643e40951'
const infinityManager = SUSHISWAP_V4_CL_POOL_MANAGER[chainId]
const feeTier = 3000
const tickSpacing = 60
const parameters: Hex =
  '0x00000000000000000000000000000000000000000000000000000000003c0000'
const recipient = '0x0000000000000000000000000000000000000001'

const uniswapPool = {
  deployment: 'uniswap-v4',
  manager: uniswapManager,
  poolId: keccak256(
    encodeAbiParameters(
      parseAbiParameters('address,address,uint24,int24,address'),
      [zeroAddress, token.address, feeTier, tickSpacing, zeroAddress],
    ),
  ),
  tickSpacing,
  feeTier,
  hooks: zeroAddress,
} satisfies SingletonPoolDescriptor

const infinityPool = {
  deployment: 'sushiswap-v4',
  manager: infinityManager,
  poolId: keccak256(
    encodeAbiParameters(
      parseAbiParameters('address,address,address,address,uint24,bytes32'),
      [
        zeroAddress,
        token.address,
        zeroAddress,
        infinityManager,
        feeTier,
        parameters,
      ],
    ),
  ),
  parameters,
  feeTier,
  hooks: zeroAddress,
} satisfies SingletonPoolDescriptor

const snwapAbi = parseAbi([
  'function snwap(address tokenIn, uint256 amountIn, address recipient, address tokenOut, uint256 amountOutMin, address executor, bytes executorData) payable returns (uint256 amountOut)',
])
const executorAbi = parseAbi([
  'function processRouteWithTransferValueOutput(address transferValueTo, uint256 amountValueTransfer, address tokenIn, uint256 amountIn, address tokenOut, uint256 amountOutQuote, address to, bytes route, bool takeSurplus, uint32 referralCode) payable returns (uint256 amountOut)',
])
const pools = [uniswapPool, infinityPool]

describe('singleton direct swaps', () => {
  it.each(['poolId', 'parameters'])(
    'requires exactly 32 bytes for %s',
    (field) => {
      const input = {
        chainId,
        ...infinityPool,
        tokenIn: evmNativeAddress,
        tokenOut: token.address,
        amount: '1000',
      }
      for (const value of [
        '0xab',
        `0x${'ab'.repeat(33)}`,
        `0x${'zz'.repeat(32)}`,
      ]) {
        expect(
          directPoolQuoteInputSchema.safeParse({ ...input, [field]: value })
            .success,
        ).toBe(false)
      }
    },
  )

  it.each(pools)('round trips the quote request for $deployment', (pool) => {
    const input = {
      pool,
      chainId,
      tokenIn: evmNativeAddress,
      tokenOut: token.address,
      amount: '1000',
    } as const
    const url = new URL(getDirectPoolQuoteUrl(input), 'https://www.sushi.com')
    expect(
      directPoolQuoteInputSchema.parse(Object.fromEntries(url.searchParams)),
    ).toEqual(input)
  })

  it.each([
    [uniswapPool, '0x8dc178efb8111bb0973dd9d722ebeff267c98f94', '06'],
    [infinityPool, SUSHISWAP_V4_CL_QUOTER[chainId], '0d'],
  ] as const)(
    'quotes and encodes both swap directions for $deployment',
    (pool, quoter, opcode) => {
      for (const [fromToken, toToken] of [
        [native, token],
        [token, native],
      ] as const) {
        const tokenIn = getEvmCurrencyAddress(fromToken)
        const tokenOut = getEvmCurrencyAddress(toToken)
        const singleton = { chainId, pool, tokenIn, tokenOut }
        const quote = getSingletonQuoteParameters(singleton, 1000n)
        expect(quote.address).toBe(quoter)
        expect(quote.args[0]).toMatchObject({
          poolKey: {
            currency0: zeroAddress,
            currency1: token.address,
            fee: feeTier,
            hooks: zeroAddress,
          },
          zeroForOne: fromToken.isNative,
          exactAmount: 1000n,
          hookData: '0x',
        })

        const { data, value } = encodeDirectPoolSwap({
          amountIn: 1000n,
          amountOut: 900n,
          amountOutMin: 890n,
          feeAmount: 0n,
          recipient,
          route: singleton,
        })
        expect(value).toBe(fromToken.isNative ? 1000n : 0n)
        const outer = decodeFunctionData({ abi: snwapAbi, data })
        expect(outer.args.slice(0, 5)).toEqual([
          getAddress(tokenIn),
          1000n,
          recipient,
          getAddress(tokenOut),
          890n,
        ])
        const route = decodeFunctionData({
          abi: executorAbi,
          data: outer.args[6],
        }).args[7]
        expect(sliceHex(route, 6, 8)).toBe('0x0001')
        expect(sliceHex(route, 8, 9)).toBe(fromToken.isNative ? '0x03' : '0x01')
        const hopOffset = fromToken.isNative ? 12 : 32
        expect(sliceHex(route, hopOffset, hopOffset + 1)).toBe(`0x${opcode}`)
        const hopPayload = sliceHex(route, hopOffset + 1)
        if (pool.deployment === 'uniswap-v4') {
          expect(sliceHex(hopPayload, 0, 20)).toBe(pool.manager)
          expect(sliceHex(hopPayload, 40, 47)).toBe(
            fromToken.isNative ? '0x01000bb800003c' : '0x00000bb800003c',
          )
        } else {
          expect(sliceHex(hopPayload, 20, 40)).toBe(SUSHISWAP_V4_VAULT[chainId])
          expect(sliceHex(hopPayload, 61, 81)).toBe(pool.manager)
          expect(sliceHex(hopPayload, 84, 116)).toBe(parameters)
        }
      }
    },
  )

  it.each(pools)('enforces the exact input range for $deployment', (pool) => {
    const route = {
      chainId,
      pool,
      tokenIn: evmNativeAddress,
      tokenOut: token.address,
    } as const
    const limit = 1n << (pool.deployment === 'uniswap-v4' ? 128n : 127n)
    expect(() => getSingletonQuoteParameters(route, 0n)).toThrow()
    expect(() => getSingletonQuoteParameters(route, limit)).toThrow()
    expect(
      getSingletonQuoteParameters(route, limit - 1n).args[0].exactAmount,
    ).toBe(limit - 1n)
  })

  it.each(pools)(
    'rejects manager and pool-key mismatches for $deployment',
    (pool) => {
      const swap = {
        chainId,
        pool,
        tokenIn: evmNativeAddress,
        tokenOut: token.address,
      } as const
      expect(getSingletonKey(swap)).toBeDefined()
      expect(
        getSingletonKey({
          ...swap,
          pool: { ...pool, manager: recipient },
        }),
      ).toBeUndefined()
      expect(
        getSingletonKey({ ...swap, pool: { ...pool, feeTier: 500 } }),
      ).toBeUndefined()
    },
  )

  it('resolves a raw Terminal pool and uses the dynamic flag, not the current LP fee', () => {
    const hooks = recipient
    const protocolPoolId = keccak256(
      encodeAbiParameters(
        parseAbiParameters('address,address,uint24,int24,address'),
        [zeroAddress, token.address, dynamicPoolFee, tickSpacing, hooks],
      ),
    )
    const key = `${chainId}:${uniswapManager}:${protocolPoolId}` as Extract<
      DirectPoolHint,
      { __typename: 'TerminalUniswapV4Pool' }
    >['key']
    const definition = {
      __typename: 'TerminalUniswapV4Pool',
      key,
      chainId,
      deployment: 'uniswap-v4-robinhood',
      dex: 'uniswap',
      manager: uniswapManager,
      protocolPoolId,
      tickSpacing,
      hook: { address: hooks, capabilities: ['SET_SWAP_FEE'] },
      fee: 0,
      quoteToken: evmNativeAddress,
      token0: {
        address: evmNativeAddress,
        symbol: 'ETH',
        name: 'Ether',
        decimals: 18,
      },
      token1: {
        address: token.address,
        symbol: 'TOKEN',
        name: 'Token',
        decimals: 18,
      },
    } satisfies DirectPoolHint

    const params = {
      directPool: definition,
      chainId,
      fromToken: native,
      toToken: token,
    }
    expect(resolveDirectPool(params)).toMatchObject({
      pool: { poolId: protocolPoolId, feeTier: dynamicPoolFee },
    })
    expect(
      resolveDirectPool({ ...params, fromToken: native.wrap() }),
    ).toBeUndefined()
    expect(
      resolveDirectPool({
        ...params,
        directPool: {
          ...definition,
          hook: { ...definition.hook, capabilities: [] },
        },
      }),
    ).toBeUndefined()

    const infinityDefinition = {
      ...definition,
      __typename: 'TerminalPancakeSwapInfinityPool' as const,
      manager: infinityManager,
      hook: null,
      protocolPoolId: infinityPool.poolId,
      fee: feeTier,
      parameters,
      deployment: 'sushi-v4-robinhood',
    }
    expect(
      resolveDirectPool({ ...params, directPool: infinityDefinition }),
    ).toEqual({
      chainId,
      pool: infinityPool,
      tokenIn: evmNativeAddress,
      tokenOut: token.address,
    })
  })

  it('matches a recorded Robinhood Uniswap V4 Initialize pool ID', () => {
    const tokenIn: EvmAddress = '0x5fc5360d0400a0fd4f2af552add042d716f1d168'
    const tokenOut: EvmAddress = '0x652720b02272c37d9328f08ee8343554d1caa8e7'
    const poolId: Hex =
      '0xfce85f9f126fef041e9ed3b47a1012d82baf3b142f4c742eca2183ef1a65900e'
    expect(
      getSingletonKey({
        chainId,
        tokenIn,
        tokenOut,
        pool: { ...uniswapPool, poolId, feeTier: 300_000, tickSpacing: 3000 },
      }),
    ).toBeDefined()
  })
})
