import fs from 'node:fs'
import {
  tradeValidator02,
  type UseEvmTradeParams,
} from 'src/lib/hooks/react-query'
import { API_BASE_URL } from 'src/lib/swap/api-base-url'
import {
  isPublicEvmChainId,
  publicClientConfig,
} from 'src/lib/wagmi/config/viem'
import { Amount } from 'sushi'
import { EvmChainId, EvmNative, USDC, USDT, WBTC } from 'sushi/evm'
import { createPublicClient, stringify } from 'viem'
import { getBlockNumber } from 'viem/actions'
import { isSwapApiEnabledChainId } from '../../../src/config'

const sender = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'

type TradeParams = Omit<
  UseEvmTradeParams,
  'chainId' | 'carbonOffset' | 'enabled' | 'recipient'
>

const chainIdArg = process.argv[2]
if (!chainIdArg) {
  throw new Error(
    `Chain ID is required, usage: 'pnpm generate-swaps <chainId>'`,
  )
}

const chainId = Number(chainIdArg)

if (Number.isNaN(chainId)) {
  throw new Error(`Chain ID must be a number, got ${chainIdArg}`)
}

if (!isSwapApiEnabledChainId(chainId) || !isPublicEvmChainId(chainId)) {
  throw new Error(`Chain ID ${chainId} is not supported by the swap API`)
}

if (!(chainId in USDC) || !(chainId in USDT) || !(chainId in WBTC)) {
  throw new Error(
    `Chain ID ${chainId} does not support one of the required tokens`,
  )
}

const publicClientOptions = publicClientConfig[chainId]
const MOCK_DIRECTORY = 'test/swap/mock'

// // To make sure we're in the right place
if (!fs.existsSync(MOCK_DIRECTORY)) {
  throw new Error(`Directory ${MOCK_DIRECTORY} does not exist`)
}

// Preserve other chains and existing recordings if generation fails.
fs.mkdirSync(MOCK_DIRECTORY, { recursive: true })

const getSwapApiResult = async ({
  fromToken,
  toToken,
  amount,
  slippagePercentage,
  source,
}: TradeParams) => {
  const params = new URL(`${API_BASE_URL}/swap/v7/${chainId}`)

  params.searchParams.set(
    'tokenIn',
    `${
      fromToken?.type === 'native'
        ? '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
        : fromToken?.wrap().address
    }`,
  )
  params.searchParams.set(
    'tokenOut',
    `${
      toToken?.type === 'native'
        ? '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
        : toToken?.wrap().address
    }`,
  )
  params.searchParams.set('amount', `${amount?.amount.toString()}`)
  params.searchParams.set('maxSlippage', `${Number(slippagePercentage) / 100}`)
  params.searchParams.set('sender', sender)
  params.searchParams.set('simulate', 'false')

  if (source !== undefined) params.searchParams.set('source', `${source}`)

  const res = await fetch(params.toString())
  if (!res.ok) throw new Error(`Swap API returned HTTP ${res.status}`)
  const json = await res.json()
  const resp = tradeValidator02.parse(json)
  if (resp.status !== 'Success')
    throw new Error('Swap API did not return a successful recording')
  return resp
}
// !

// Assume 100MATIC for Polygon, 1PROBABLY_ETH for the rest
const nativeAmounts: Partial<Record<EvmChainId, Amount<EvmNative>>> = {
  [EvmChainId.POLYGON]: new Amount(
    EvmNative.fromChainId(EvmChainId.POLYGON),
    1e20,
  ),
}
const nativeAmount =
  nativeAmounts[chainId] || new Amount(EvmNative.fromChainId(chainId), 1e18)

const trades: Record<string, TradeParams> = {}
trades[`${chainId}-native-to-usdc`] = {
  fromToken: EvmNative.fromChainId(chainId),
  toToken: USDC[chainId as keyof typeof USDC],
  amount: nativeAmount,
  slippagePercentage: '0.5',
}

trades[`${chainId}-native-to-usdt`] = {
  fromToken: EvmNative.fromChainId(chainId),
  toToken: USDT[chainId as keyof typeof USDT],
  amount: nativeAmount,
  slippagePercentage: '0.5',
}

trades[`${chainId}-native-to-wbtc`] = {
  fromToken: EvmNative.fromChainId(chainId),
  toToken: WBTC[chainId as keyof typeof WBTC],
  amount: nativeAmount,
  slippagePercentage: '0.5',
}

trades[`${chainId}-unwrap`] = {
  fromToken: EvmNative.fromChainId(chainId).wrap(),
  toToken: EvmNative.fromChainId(chainId),
  amount: nativeAmount,
  slippagePercentage: '0.5',
}

trades[`${chainId}-usdc-to-native`] = {
  fromToken: USDC[chainId as keyof typeof USDC],
  toToken: EvmNative.fromChainId(chainId),
  amount: new Amount(USDC[chainId as keyof typeof USDC], 1e6),
  slippagePercentage: '0.5',
}

trades[`${chainId}-usdc-to-usdt`] = {
  fromToken: USDC[chainId as keyof typeof USDC],
  toToken: USDT[chainId as keyof typeof USDT],
  amount: new Amount(USDC[chainId as keyof typeof USDC], 1e6),
  slippagePercentage: '0.5',
}

trades[`${chainId}-usdt-to-native`] = {
  fromToken: USDT[chainId as keyof typeof USDT],
  toToken: EvmNative.fromChainId(chainId),
  amount: new Amount(USDT[chainId as keyof typeof USDT], 1e6),
  slippagePercentage: '0.5',
}

trades[`${chainId}-wrap`] = {
  fromToken: EvmNative.fromChainId(chainId),
  toToken: EvmNative.fromChainId(chainId).wrap(),
  amount: nativeAmount,
  slippagePercentage: '0.5',
}

async function main(): Promise<void> {
  const blockNumber = await getBlockNumber(
    createPublicClient(publicClientOptions),
  )
  console.log('Block number: ', blockNumber)

  const recordings = await Promise.all(
    Object.entries(trades).map(async ([name, trade]) => ({
      name,
      result: await getSwapApiResult(trade),
    })),
  )
  for (const { name, result } of recordings) {
    fs.writeFileSync(
      `${MOCK_DIRECTORY}/${name}.json`,
      stringify(result, null, 2),
    )
  }
  fs.writeFileSync(
    `${MOCK_DIRECTORY}/${chainId}-manifest.json`,
    JSON.stringify(
      { chainId, forkBlockNumber: Number(blockNumber), sender, apiVersion: 7 },
      null,
      2,
    ),
  )
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
