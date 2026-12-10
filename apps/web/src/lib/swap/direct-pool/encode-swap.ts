import {
  type EvmAddress,
  EvmChainId,
  type EvmCurrency,
  evmNativeAddress,
  getEvmCurrencyAddress,
  isEvmWNativeSupported,
  type LaunchpadV2ChainId,
  UI_FEE_COLLECTOR_ADDRESS,
} from 'sushi/evm'
import {
  concatHex,
  encodeFunctionData,
  encodePacked,
  type Hex,
  isAddressEqual,
  parseAbi,
} from 'viem'
import { encodeSingletonSwap } from './protocols/singleton'
import { encodeV3Route } from './protocols/v3'
import { getFeeBips } from './trade-result'
import type { SingletonPoolRoute } from './types'

const ROUTE_PROCESSOR_ADDRESS = {
  [EvmChainId.ROBINHOOD]: '0x0e867974275cd31c25015c2753c9d75f9f355379',
  [EvmChainId.ARC]: '0x7906320f8247E36dD9b7B005C8DC740ED4EcC29D',
} as const satisfies Record<LaunchpadV2ChainId, EvmAddress>

const routeProcessorAbi = parseAbi([
  'function processRouteWithTransferValueOutput(address transferValueTo, uint256 amountValueTransfer, address tokenIn, uint256 amountIn, address tokenOut, uint256 amountOutQuote, address to, bytes route, bool takeSurplus, uint32 referralCode) payable returns (uint256 amountOut)',
])

const redSnwapperAbi = parseAbi([
  'function snwap(address tokenIn, uint256 amountIn, address recipient, address tokenOut, uint256 amountOutMin, address executor, bytes executorData) payable returns (uint256 amountOut)',
])

type V3SwapTarget = {
  chainId: LaunchpadV2ChainId
  poolAddress: EvmAddress
  fromToken: EvmCurrency
  toToken: EvmCurrency
}

export function encodeDirectPoolSwap(
  params: {
    amountIn: bigint
    amountOut: bigint
    amountOutMin: bigint
    fee: number
    recipient: EvmAddress
  } & (V3SwapTarget | { singleton: SingletonPoolRoute }),
): { data: Hex; value: bigint } {
  const { amountIn, amountOut, amountOutMin, fee, recipient } = params
  const chainId =
    'singleton' in params ? params.singleton.chainId : params.chainId
  const routeProcessor = ROUTE_PROCESSOR_ADDRESS[chainId]
  const feeAmount = (amountOut * getFeeBips(fee)) / 10_000n
  const { tokenIn, tokenOut, route } =
    'singleton' in params
      ? {
          ...params.singleton,
          route: encodeSingletonRoute(params.singleton, routeProcessor),
        }
      : encodeV3SwapRoute(params, routeProcessor)

  const executorData = encodeFunctionData({
    abi: routeProcessorAbi,
    functionName: 'processRouteWithTransferValueOutput',
    args: [
      UI_FEE_COLLECTOR_ADDRESS[chainId],
      feeAmount,
      tokenIn,
      amountIn,
      tokenOut,
      amountOut,
      recipient,
      route,
      true,
      1,
    ],
  })

  return {
    data: encodeFunctionData({
      abi: redSnwapperAbi,
      functionName: 'snwap',
      args: [
        tokenIn,
        amountIn,
        recipient,
        tokenOut,
        amountOutMin,
        routeProcessor,
        executorData,
      ],
    }),
    value: isAddressEqual(tokenIn, evmNativeAddress) ? amountIn : 0n,
  }
}

function encodeSingletonRoute(
  swap: SingletonPoolRoute,
  routeProcessor: EvmAddress,
): Hex {
  const header = encodePacked(['uint48', 'uint16'], [1, 1])
  const input = isAddressEqual(swap.tokenIn, evmNativeAddress)
    ? encodePacked(['uint8', 'uint8', 'uint16'], [3, 1, 65_535])
    : encodePacked(
        ['uint8', 'address', 'uint8', 'uint16'],
        [1, swap.tokenIn, 1, 65_535],
      )
  return concatHex([header, input, encodeSingletonSwap(swap, routeProcessor)])
}

function encodeV3SwapRoute(
  { chainId, fromToken, toToken, poolAddress }: V3SwapTarget,
  routeProcessor: EvmAddress,
): { tokenIn: EvmAddress; tokenOut: EvmAddress; route: Hex } {
  if (
    (fromToken.isNative || toToken.isNative) &&
    !isEvmWNativeSupported(chainId)
  )
    throw new Error('Native wrapping is not supported on this chain')
  return {
    tokenIn: getEvmCurrencyAddress(fromToken),
    tokenOut: getEvmCurrencyAddress(toToken),
    route: encodeV3Route({ fromToken, toToken, poolAddress, routeProcessor }),
  }
}
