import {
  type EvmAddress,
  EvmChainId,
  evmNativeAddress,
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
import { encodeSingletonSwap, isSingletonRoute } from './protocols/singleton'
import { getV3PoolTokens } from './protocols/v3'
import type { DirectPoolRoute } from './types'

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

// One destination taking 100% of this input.
function encodeInput(token: EvmAddress): Hex {
  return isAddressEqual(token, evmNativeAddress)
    ? encodePacked(['uint8', 'uint8', 'uint16'], [3, 1, 65_535])
    : encodePacked(
        ['uint8', 'address', 'uint8', 'uint16'],
        [1, token, 1, 65_535],
      )
}

function encodeRoute(route: DirectPoolRoute, processor: EvmAddress): Hex {
  const { tokenIn, tokenOut } = route
  if (isSingletonRoute(route)) {
    return concatHex([
      encodePacked(['uint48', 'uint16'], [1, 1]),
      encodeInput(tokenIn),
      encodeSingletonSwap(route, processor),
    ])
  }

  const { input, output, zeroForOne } = getV3PoolTokens(route)
  const commands = [encodePacked(['uint8', 'uint40', 'uint16'], [1, 0, 2])]
  if (isAddressEqual(tokenIn, evmNativeAddress)) {
    commands.push(
      encodeInput(tokenIn),
      encodePacked(
        ['uint8', 'uint8', 'address', 'address'],
        [2, 1, processor, input],
      ),
    )
  }
  commands.push(
    encodeInput(input),
    encodePacked(
      ['uint8', 'address', 'bool', 'address', 'uint8', 'uint48'],
      [1, route.pool.address, zeroForOne, processor, 0, 0],
    ),
  )
  if (isAddressEqual(tokenOut, evmNativeAddress)) {
    commands.push(
      encodeInput(output),
      encodePacked(['uint8', 'uint8', 'address'], [2, 0, processor]),
    )
  }
  return concatHex(commands)
}

export function encodeDirectPoolSwap({
  route,
  amountIn,
  amountOut,
  amountOutMin,
  feeAmount,
  recipient,
}: {
  route: DirectPoolRoute
  amountIn: bigint
  amountOut: bigint
  amountOutMin: bigint
  feeAmount: bigint
  recipient: EvmAddress
}): { data: Hex; value: bigint } {
  const { chainId, tokenIn, tokenOut } = route
  const processor = ROUTE_PROCESSOR_ADDRESS[chainId]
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
      encodeRoute(route, processor),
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
        processor,
        executorData,
      ],
    }),
    value: isAddressEqual(tokenIn, evmNativeAddress) ? amountIn : 0n,
  }
}
