import type { UseEvmTradeReturn } from 'src/lib/hooks/react-query/trade/types'
import { tradeValidator02 } from 'src/lib/hooks/react-query/trade/validator02'
import { Amount, Percent, Price } from 'sushi'
import {
  type EvmAddress,
  EvmChainId,
  type EvmCurrency,
  EvmNative,
  EvmToken,
  evmNativeAddress,
  RED_SNWAPPER_ADDRESS,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  UI_FEE_COLLECTOR_ADDRESS,
} from 'sushi/evm'
import {
  createPublicClient,
  decodeAbiParameters,
  defineChain,
  http,
  isHex,
  zeroAddress,
} from 'viem'
import { describe, expect, test } from 'vitest'
import { encodeDirectPoolSwap } from './encode-swap'
import { getDirectPoolQuoteContractParameters } from './protocols/v3'
import { quoteDirectPool } from './quote-pool'
import { applyOutputFee, getBetterTrade } from './trade-result'
import type { SingletonPoolDescriptor } from './types'

const LIVE_TESTS_ENABLED = process.env.RUN_LIVE_DIRECT_POOL_TESTS === 'true'
const CHAIN_ID = EvmChainId.ROBINHOOD
const AMOUNT_IN = 1_000_000_000_000_000n
const FEE = 0.0035
const SENDER = '0x56d1670070C8f015c5c5ADF717b8B04012d353C2'
const POOL = '0x0da374E5fEFb5cCBCaBd2113Bd7700232fC5B84F'
const TOKEN = new EvmToken({
  chainId: CHAIN_ID,
  address: '0x66175075f60c893456ee6a0237ed0f548a9023a2',
  decimals: 18,
  symbol: 'SUSHICAT',
  name: 'Sushi Cat',
})
const NATIVE = EvmNative.fromChainId(CHAIN_ID)

const robinhood = defineChain({
  id: CHAIN_ID,
  name: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://rpc.mainnet.chain.robinhood.com'] },
  },
})
const client = createPublicClient({
  chain: robinhood,
  transport: http(),
})

function makeTrade(
  amountIn: bigint,
  amountOut: bigint,
  routingSource: string,
): UseEvmTradeReturn {
  const input = new Amount<EvmCurrency>(NATIVE, amountIn)
  const output = new Amount<EvmCurrency>(TOKEN, amountOut)

  return {
    swapPrice: new Price({ baseAmount: input, quoteAmount: output }),
    priceImpact: new Percent(0),
    amountIn: input,
    amountOut: output,
    minAmountOut: output,
    gasSpent: undefined,
    gasSpentUsd: undefined,
    route: undefined,
    status: 'Success',
    tx: undefined,
    tokenTax: undefined,
    fee: undefined,
    routingSource,
  }
}

describe.skipIf(!LIVE_TESTS_ENABLED)(
  'live aggregator/direct pool comparison',
  () => {
    test('quotes and simulates both paths for the reported launch token', async () => {
      const params = new URL('https://api.sushi.com/swap/v7/4663')
      params.searchParams.set(
        'tokenIn',
        '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
      )
      params.searchParams.set('tokenOut', TOKEN.address)
      params.searchParams.set('amount', AMOUNT_IN.toString())
      params.searchParams.set('maxSlippage', '0.005')
      params.searchParams.set('sender', SENDER)
      params.searchParams.set('simulate', 'false')
      params.searchParams.set('fee', FEE.toString())
      params.searchParams.set('feeBy', 'output')
      params.searchParams.set('feeReceiver', UI_FEE_COLLECTOR_ADDRESS[CHAIN_ID])

      const response = await fetch(params)
      const aggregator = tradeValidator02.parse(await response.json())
      if (aggregator.status !== 'Success' || !aggregator.tx) {
        throw new Error('Aggregator did not return an executable route')
      }
      if (!isHex(aggregator.tx.data)) {
        throw new Error('Aggregator returned invalid calldata')
      }

      const directQuote = await client.readContract(
        getDirectPoolQuoteContractParameters({
          chainId: CHAIN_ID,
          amount: AMOUNT_IN,
          tokenIn: NATIVE.wrap().address,
          tokenOut: TOKEN.address,
          pool: {
            deployment: 'sushiswap-v3',
            address: POOL,
            feeTier: 10_000,
          },
        }),
      )
      const directAmountOut = directQuote[0]
      const aggregatorAmountOut = BigInt(aggregator.assumedAmountOut)
      const aggregatorTrade = makeTrade(
        AMOUNT_IN,
        aggregatorAmountOut,
        'Aggregator',
      )
      const directTrade = makeTrade(AMOUNT_IN, directAmountOut, 'Direct pool')
      const expected =
        directAmountOut > aggregatorAmountOut ? directTrade : aggregatorTrade

      expect(getBetterTrade(aggregatorTrade, directTrade)).toBe(expected)

      const aggregatorSimulation = await client.call({
        account: SENDER,
        to: aggregator.tx.to,
        data: aggregator.tx.data,
        value: aggregator.tx.value,
      })
      expect(aggregatorSimulation.data).toBeDefined()

      const netDirectAmountOut = applyOutputFee(directAmountOut, FEE)
      const directSwap = encodeDirectPoolSwap({
        amountIn: AMOUNT_IN,
        amountOut: directAmountOut,
        amountOutMin: (netDirectAmountOut * 995n) / 1_000n,
        chainId: CHAIN_ID,
        fee: FEE,
        fromToken: NATIVE,
        poolAddress: POOL,
        recipient: SENDER,
        toToken: TOKEN,
      })
      const directSimulation = await client.call({
        account: SENDER,
        to: RED_SNWAPPER_ADDRESS[CHAIN_ID],
        data: directSwap.data,
        value: directSwap.value,
      })
      expect(directSimulation.data).toBeDefined()
    }, 30_000)
  },
)

describe.skipIf(!LIVE_TESTS_ENABLED)('singleton pools on Robinhood', () => {
  const cases: {
    pool: SingletonPoolDescriptor
    token: EvmAddress
  }[] = [
    {
      pool: {
        deployment: 'uniswap-v4',
        manager: '0x8366a39cc670b4001a1121b8f6a443a643e40951',
        poolId:
          '0x387bf619da4d3fb62bb276482693dba1b9b3520f573cabdfe033384a24125982',
        feeTier: 500,
        tickSpacing: 10,
        hooks: zeroAddress,
      },
      token: '0x5fc5360d0400a0fd4f2af552add042d716f1d168',
    },
    {
      pool: {
        deployment: 'sushiswap-v4',
        manager: SUSHISWAP_V4_CL_POOL_MANAGER[CHAIN_ID],
        poolId:
          '0xb65941db45f75aa4459849be5aad2e937f27265bd2ceaf109bb30a3006a2f25e',
        feeTier: 10_000,
        parameters:
          '0x0000000000000000000000000000000000000000000000000000000000c80000',
        hooks: zeroAddress,
      },
      token: '0x40a8cfcb557dfa1c5cde598de1cd831a32ab8ca8',
    },
  ]

  test.each(cases)(
    'quotes and simulates a native buy via $pool.deployment',
    async ({ pool, token }) => {
      const amount = 1_000_000_000_000n
      const singleton = {
        chainId: CHAIN_ID,
        pool,
        tokenIn: evmNativeAddress,
        tokenOut: token,
      } as const
      const quote = await quoteDirectPool(client, singleton, amount)
      expect(quote.amountOut).toBeGreaterThan(0n)
      const minAmountOut = (applyOutputFee(quote.amountOut, FEE) * 98n) / 100n
      const encoded = encodeDirectPoolSwap({
        singleton,
        amountIn: amount,
        amountOut: quote.amountOut,
        amountOutMin: minAmountOut,
        fee: FEE,
        recipient: SENDER,
      })
      const result = await client.call({
        account: SENDER,
        to: RED_SNWAPPER_ADDRESS[CHAIN_ID],
        ...encoded,
      })
      expect(result.data).toBeDefined()
      const [amountOut] = decodeAbiParameters(
        [{ type: 'uint256' }],
        result.data ?? '0x',
      )
      expect(amountOut).toBeGreaterThanOrEqual(minAmountOut)
    },
    30_000,
  )
})
