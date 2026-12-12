import { getSwapApiTokenAddress } from 'src/lib/hooks/react-query/trade/api-adapter'
import type { UseEvmTradeReturn } from 'src/lib/hooks/react-query/trade/types'
import { tradeValidator02 } from 'src/lib/hooks/react-query/trade/validator02'
import { Amount } from 'sushi'
import {
  type EvmAddress,
  EvmChainId,
  type EvmCurrency,
  EvmNative,
  EvmToken,
  evmNativeAddress,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  UI_FEE_COLLECTOR_ADDRESS,
} from 'sushi/evm'
import {
  createPublicClient,
  decodeAbiParameters,
  defineChain,
  http,
  zeroAddress,
} from 'viem'
import { describe, expect, test } from 'vitest'
import { getBetterTrade } from './combine-evm-trade-queries'
import { quoteDirectPool } from './quote-pool'
import { createDirectPoolTrade } from './trade-result'
import type { DirectPoolRoute, SingletonPoolDescriptor } from './types'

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

async function simulateDirectSwap(
  route: DirectPoolRoute,
  toToken: EvmCurrency,
  amount: bigint,
  slippagePercentage: string,
): Promise<UseEvmTradeReturn> {
  const quote = await quoteDirectPool(client, route, amount)
  const { estimatedGas, ...trade } = await createDirectPoolTrade({
    route,
    quote,
    toToken,
    amountIn: new Amount(NATIVE, amount),
    fee: FEE,
    slippagePercentage,
    wallet: { address: SENDER, recipient: SENDER, client },
  })
  expect(estimatedGas).toBeGreaterThan(0n)
  if (!trade.tx) throw new Error('Missing direct transaction')
  const { to, data, value } = trade.tx
  const result = await client.call({ account: SENDER, to, data, value })
  const [amountOut] = decodeAbiParameters(
    [{ type: 'uint256' }],
    result.data ?? '0x',
  )
  expect(amountOut).toBeGreaterThanOrEqual(trade.minAmountOut.amount)
  return { ...trade, gasSpent: undefined, gasSpentUsd: undefined }
}

describe.skipIf(!LIVE_TESTS_ENABLED)(
  'live aggregator/direct pool comparison',
  () => {
    test('quotes and simulates both paths for the reported launch token', async () => {
      const params = new URL('https://api.sushi.com/swap/v7/4663')
      params.searchParams.set('tokenIn', getSwapApiTokenAddress(NATIVE))
      params.searchParams.set('tokenOut', getSwapApiTokenAddress(TOKEN))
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

      const directTrade = await simulateDirectSwap(
        {
          chainId: CHAIN_ID,
          tokenIn: evmNativeAddress,
          tokenOut: TOKEN.address,
          pool: { deployment: 'sushiswap-v3', address: POOL, feeTier: 10_000 },
        },
        TOKEN,
        AMOUNT_IN,
        '0.5',
      )
      const aggregatorAmountOut = BigInt(aggregator.assumedAmountOut)
      const aggregatorTrade: UseEvmTradeReturn = {
        ...directTrade,
        amountOut: new Amount(TOKEN, aggregatorAmountOut),
        routingSource: 'Aggregator',
        tx: aggregator.tx,
      }
      expect(getBetterTrade(aggregatorTrade, directTrade)).toBe(
        directTrade.amountOut?.gt(aggregatorAmountOut)
          ? directTrade
          : aggregatorTrade,
      )

      const aggregatorSimulation = await client.call({
        account: SENDER,
        to: aggregator.tx.to,
        data: aggregator.tx.data,
        value: aggregator.tx.value,
      })
      expect(aggregatorSimulation.data).toBeDefined()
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
      await simulateDirectSwap(
        singleton,
        new EvmToken({
          chainId: CHAIN_ID,
          address: token,
          decimals: 18,
          name: 'Token',
          symbol: 'TOKEN',
        }),
        amount,
        '2',
      )
    },
    30_000,
  )
})
