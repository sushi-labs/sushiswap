import { getEvmTradeGasCost } from 'src/lib/hooks/react-query/trade/evm-trade-gas-margin'
import { getEvmSwapFee } from 'src/lib/swap/fee'
import { Amount, Fraction } from 'sushi'
import {
  EURC,
  type EvmAddress,
  EvmChainId,
  type EvmCurrency,
  EvmNative,
  EvmToken,
  evmNativeAddress,
  getEvmCurrencyAddress,
  RED_SNWAPPER_ADDRESS,
  USDC,
} from 'sushi/evm'
import { decodeFunctionData, getAddress, type Hex, parseAbi } from 'viem'
import { describe, expect, it, vi } from 'vitest'
import { encodeDirectPoolSwap } from './encode-swap'
import { isSingletonRoute } from './protocols/singleton'
import { getV3QuoteParameters } from './protocols/v3'
import { resolveDirectPool } from './resolve-pool'
import { createDirectPoolTrade } from './trade-result'
import type { DirectPool } from './types'

const launchToken = new EvmToken({
  chainId: EvmChainId.ROBINHOOD,
  address: '0x66175075f60c893456ee6a0237ed0f548a9023a2',
  decimals: 18,
  symbol: 'SUSHICAT',
  name: 'Sushi Cat',
})
const weth = EvmNative.fromChainId(EvmChainId.ROBINHOOD).wrap()
const native = EvmNative.fromChainId(EvmChainId.ROBINHOOD)
const recipient = '0x56d1670070C8f015c5c5ADF717b8B04012d353C2'
const directPool: DirectPool = {
  deployment: 'sushiswap-v3',
  address: '0x0da374E5fEFb5cCBCaBd2113Bd7700232fC5B84F',
  token0: weth.address,
  token1: launchToken.address,
  feeTier: 10_000,
}

const redSnwapperAbi = parseAbi([
  'function snwap(address tokenIn, uint256 amountIn, address recipient, address tokenOut, uint256 amountOutMin, address executor, bytes executorData) payable returns (uint256 amountOut)',
])
const routeProcessorAbi = parseAbi([
  'function processRouteWithTransferValueOutput(address transferValueTo, uint256 amountValueTransfer, address tokenIn, uint256 amountIn, address tokenOut, uint256 amountOutQuote, address to, bytes route, bool takeSurplus, uint32 referralCode) payable returns (uint256 amountOut)',
])

function decodeCommands(data: Hex): {
  executor: EvmAddress
  minAmountOut: bigint
  feeAmount: bigint
  route: Hex
  tokenIn: EvmAddress
  tokenOut: EvmAddress
} {
  const outer = decodeFunctionData({ abi: redSnwapperAbi, data })
  if (outer.functionName !== 'snwap') throw new Error('Unexpected outer call')

  const inner = decodeFunctionData({
    abi: routeProcessorAbi,
    data: outer.args[6],
  })
  if (inner.functionName !== 'processRouteWithTransferValueOutput') {
    throw new Error('Unexpected executor')
  }

  return {
    executor: outer.args[5],
    minAmountOut: outer.args[4],
    feeAmount: inner.args[1],
    route: inner.args[7],
    tokenIn: outer.args[0],
    tokenOut: outer.args[3],
  }
}

const wallet = {
  address: recipient,
  recipient,
  client: { estimateGas: vi.fn(async () => 100_000n) },
} as const

function tradeParams(
  fromToken: EvmCurrency,
  toToken: EvmCurrency,
  pool: DirectPool = directPool,
) {
  const route = resolveDirectPool({
    chainId: fromToken.chainId,
    fromToken,
    toToken,
    directPool: pool,
  })
  if (!route || isSingletonRoute(route)) throw new Error('Expected a V3 route')
  return {
    route,
    amountIn: new Amount(fromToken, 1000n),
    toToken,
    quote: { amountOut: 10_000n, gasEstimate: 30_000n },
    slippagePercentage: '0.5',
    fee: getEvmSwapFee({
      fromToken,
      toToken,
      fee: 0.0035,
      recipient,
      sender: wallet.address,
    }),
  }
}

describe('direct pool route', () => {
  it('uses the wrapped token to quote native ETH in both directions', () => {
    const buy = tradeParams(native, launchToken)
    const sell = tradeParams(launchToken, native)
    expect(getV3QuoteParameters(buy.route, 1000n).args[0].tokenIn).toBe(
      weth.address,
    )
    expect(getV3QuoteParameters(sell.route, 1000n).args[0].tokenOut).toBe(
      weth.address,
    )
  })

  it('rejects missing pools, other pairs, and cross-chain selections', () => {
    const params = {
      chainId: EvmChainId.ROBINHOOD,
      fromToken: native,
      toToken: launchToken,
      directPool,
    }
    expect(
      resolveDirectPool({ ...params, directPool: undefined }),
    ).toBeUndefined()
    expect(
      resolveDirectPool({
        ...params,
        fromToken: native.wrap(),
        toToken: native,
      }),
    ).toBeUndefined()
    expect(
      resolveDirectPool({ ...params, toToken: USDC[EvmChainId.ARC] }),
    ).toBeUndefined()
    expect(
      resolveDirectPool({ ...params, chainId: EvmChainId.ARC }),
    ).toBeUndefined()
  })

  it('uses the exact same fee and minimum for the preview and simulated calldata', async () => {
    const params = tradeParams(native, launchToken)
    const quote = { amountOut: 10_001n, gasEstimate: 30_000n }
    const preview = await createDirectPoolTrade({ ...params, quote })
    const swap = await createDirectPoolTrade({ ...params, quote, wallet })
    expect(preview.tx).toBeUndefined()
    expect(preview.estimatedGas).toBe(30_000n)
    expect(swap.estimatedGas).toBe(100_000n)
    expect(swap.minAmountOut.amount).toBe((9966n * 995n) / 1000n)
    expect(swap.minAmountOut).toEqual(preview.minAmountOut)
    expect(swap.tx).toMatchObject({
      to: RED_SNWAPPER_ADDRESS[EvmChainId.ROBINHOOD],
      from: recipient,
      gas: '100000',
      value: 1000n,
    })
    if (!swap.tx) throw new Error('Missing transaction')
    expect(wallet.client.estimateGas).toHaveBeenCalledWith({
      account: recipient,
      to: swap.tx.to,
      value: swap.tx.value,
      data: swap.tx.data,
    })
    expect(decodeCommands(swap.tx.data)).toMatchObject({
      executor: '0x0e867974275Cd31C25015C2753C9d75F9f355379',
      feeAmount: 35n,
      minAmountOut: preview.minAmountOut.amount,
      route: expect.stringContaining(directPool.address.slice(2).toLowerCase()),
      tokenIn: getAddress(evmNativeAddress),
      tokenOut: getAddress(launchToken.address),
    })
  })

  it('displays the exact fee encoded for the collector, independent of slippage', async () => {
    const trade = await createDirectPoolTrade({
      ...tradeParams(native, launchToken),
      quote: { amountOut: 10n ** 18n, gasEstimate: 30_000n },
      slippagePercentage: '5',
      wallet,
    })
    if (!trade.tx) throw new Error('Missing transaction')
    expect(decodeCommands(trade.tx.data).feeAmount).toBe(3_500_000_000_000_000n)
    expect(trade.fee).toBe('0.0035 SUSHICAT')
  })

  it('rejects empty quotes and failed simulations', async () => {
    const params = tradeParams(native, launchToken)
    await expect(
      createDirectPoolTrade({
        ...params,
        quote: { ...params.quote, amountOut: 0n },
      }),
    ).rejects.toThrow('Empty direct pool quote')
    wallet.client.estimateGas.mockRejectedValueOnce(new Error('Reverted'))
    await expect(createDirectPoolTrade({ ...params, wallet })).rejects.toThrow(
      'Reverted',
    )
  })

  it('reports estimated gas in native and USD terms', () => {
    expect(
      getEvmTradeGasCost({
        chainId: EvmChainId.ROBINHOOD,
        estimatedGas: 100_000n,
        gasPrice: 1_000_000_000n,
        nativePrice: new Fraction(2_000),
      }),
    ).toEqual({
      gasSpent: '0.00018',
      gasSpentUsd: '0.36',
    })
    expect(
      getEvmTradeGasCost({
        chainId: EvmChainId.ROBINHOOD,
        estimatedGas: 100_000n,
        gasPrice: undefined,
        nativePrice: new Fraction(2_000),
      }),
    ).toEqual({
      gasSpent: undefined,
      gasSpentUsd: undefined,
    })
  })

  it('uses the same launch pool directly for WETH input', async () => {
    const { tx } = await createDirectPoolTrade({
      ...tradeParams(weth, launchToken),
      wallet,
    })
    if (!tx) throw new Error('Missing transaction')
    expect(tx.value).toBe(0n)
    const decoded = decodeCommands(tx.data)
    expect(decoded.route).toMatch(
      new RegExp(
        `^0x010000000000000201${weth.address.slice(2)}01ffff01${directPool.address.slice(2)}`,
        'i',
      ),
    )
  })

  it('unwraps WETH output after a single-hop sell', async () => {
    const { tx } = await createDirectPoolTrade({
      ...tradeParams(launchToken, native),
      fee: 0.01,
      wallet,
    })
    if (!tx) throw new Error('Missing transaction')
    expect(tx.value).toBe(0n)
    const decoded = decodeCommands(tx.data)
    expect(decoded).toMatchObject({
      feeAmount: 100n,
      tokenIn: getAddress(launchToken.address),
      tokenOut: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
    })
    expect(decoded.route.toLowerCase()).toContain(
      `01${weth.address.slice(2).toLowerCase()}01ffff0200`,
    )
  })
})

describe('Arc direct pool swaps', () => {
  const chainId = EvmChainId.ARC
  const usdc = USDC[chainId]
  const token = new EvmToken({
    chainId,
    address: '0xb96022bdfe1aa1d12e8925e57111204b2c711b60',
    decimals: 18,
    symbol: 'USDCAT',
    name: 'USDCAT',
  })
  const pool = {
    deployment: 'sushiswap-v3',
    address: '0xcfff2b70c3c6159521440ff1d8d5d794d18c8975',
    token0: usdc.address,
    token1: token.address,
    feeTier: 10_000,
  } as const

  it('encodes no fee on a fee-exempt stable pair', async () => {
    const eurc = EURC[chainId]
    const stablePool = {
      ...pool,
      address: '0xb50d2ed03f5922863ae072a017d9583d6d9ed764',
      token1: eurc.address,
    } as const
    const params = tradeParams(usdc, eurc, stablePool)
    const swap = await createDirectPoolTrade({ ...params, wallet })
    expect(swap.fee).toBe('$0')
    if (!swap.tx) throw new Error('Missing transaction')
    expect(decodeCommands(swap.tx.data).feeAmount).toBe(0n)
    expect(swap.minAmountOut.amount).toBe(9950n)
  })

  it.each(['buy', 'sell'])(
    'encodes a direct ERC-20 %s on Arc',
    async (side) => {
      const fromToken = side === 'buy' ? usdc : token
      const toToken = side === 'buy' ? token : usdc
      const params = tradeParams(fromToken, toToken, pool)
      const { tx } = await createDirectPoolTrade({
        ...params,
        wallet,
        fee: 0.01,
      })
      if (!tx) throw new Error('Missing transaction')
      expect(tx.value).toBe(0n)
      const decoded = decodeCommands(tx.data)
      expect(decoded).toMatchObject({
        executor: getAddress('0x7906320f8247E36dD9b7B005C8DC740ED4EcC29D'),
        tokenIn: getAddress(fromToken.address),
        tokenOut: getAddress(toToken.address),
        feeAmount: 100n,
      })
      expect(decoded.route.toLowerCase()).toContain(pool.address.slice(2))
      expect(
        getV3QuoteParameters(params.route, 100_000n).address.toLowerCase(),
      ).toBe('0x475d8dab6decbbf89db860d2673f2472fa58e5f4')
    },
  )

  it('uses the Uniswap V3 quoter for a Uniswap V3 deployment', () => {
    const quote = getV3QuoteParameters(
      {
        chainId,
        pool: {
          deployment: 'uniswap-v3',
          address: '0xD37E0B8cA5c36B35aF27Af35F66a8E13Ee131eb0',
          feeTier: pool.feeTier,
        },
        tokenIn: usdc.address,
        tokenOut: token.address,
      },
      100_000n,
    )

    expect(quote.address).toBe('0x7DfD4F31be6814D2906BDE155c3e1B146EAc1468')
    expect(quote.functionName).toBe('quoteExactInputSingle')
  })

  it.each([
    { ...pool, deployment: 'uniswap-v3' as const },
    { ...pool, feeTier: 500 },
    { ...pool, address: token.address },
  ])('rejects a pool that does not match the quote', (pool) => {
    expect(() =>
      getV3QuoteParameters(
        {
          chainId,
          pool,
          tokenIn: usdc.address,
          tokenOut: token.address,
        },
        100_000n,
      ),
    ).toThrow('Pool does not match its deployment')
  })

  it('rejects native USDC instead of treating 18-decimal units as ERC-20 units', () => {
    const fromToken = EvmNative.fromChainId(chainId)
    expect(
      resolveDirectPool({
        chainId,
        fromToken,
        toToken: token,
        directPool: pool,
      }),
    ).toBeUndefined()
    expect(() =>
      encodeDirectPoolSwap({
        route: {
          chainId,
          pool,
          tokenIn: getEvmCurrencyAddress(fromToken),
          tokenOut: token.address,
        },
        recipient,
        amountIn: 100_000n,
        amountOut: 10_000n,
        amountOutMin: 9_000n,
        feeAmount: 100n,
      }),
    ).toThrow('Native wrapping is not supported')
  })
})
