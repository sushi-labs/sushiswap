import {
  computeSushiSwapV3PoolAddress,
  type EvmAddress,
  EvmChainId,
  evmNativeAddress,
  isEvmWNativeSupported,
  type LaunchpadV2ChainId,
  SUSHISWAP_V3_FACTORY_ADDRESS,
  SUSHISWAP_V3_QUOTER,
  UNISWAP_V3_FACTORY_ADDRESS,
  UNISWAP_V3_INIT_CODE_HASH,
  WNATIVE_ADDRESS,
} from 'sushi/evm'
import { type ContractFunctionParameters, isAddressEqual, parseAbi } from 'viem'
import type { V3PoolRoute } from '../types'

const directPoolQuoterAbi = parseAbi([
  'function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96) params) view returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
])

const uniswapQuoters = {
  [EvmChainId.ARC]: '0x7DfD4F31be6814D2906BDE155c3e1B146EAc1468',
  [EvmChainId.ROBINHOOD]: '0x33e885eD0Ec9bF04EcfB19341582aADCb4c8A9E7',
} as const satisfies Record<LaunchpadV2ChainId, EvmAddress>

function poolToken(chainId: LaunchpadV2ChainId, token: EvmAddress): EvmAddress {
  if (!isAddressEqual(token, evmNativeAddress)) return token
  if (!isEvmWNativeSupported(chainId)) {
    throw new Error('Native wrapping is not supported on this chain')
  }
  return WNATIVE_ADDRESS[chainId]
}

// The quoter selects by pair and fee, while the swap targets pool.address.
export function getV3PoolTokens({
  chainId,
  pool,
  tokenIn,
  tokenOut,
}: V3PoolRoute): {
  input: EvmAddress
  output: EvmAddress
  zeroForOne: boolean
} {
  const input = poolToken(chainId, tokenIn)
  const output = poolToken(chainId, tokenOut)
  const zeroForOne = input.toLowerCase() < output.toLowerCase()
  const isUniswap = pool.deployment === 'uniswap-v3'
  const expectedPool = computeSushiSwapV3PoolAddress({
    chainId,
    factoryAddress: isUniswap
      ? UNISWAP_V3_FACTORY_ADDRESS[chainId]
      : SUSHISWAP_V3_FACTORY_ADDRESS[chainId],
    initCodeHashManualOverride: isUniswap
      ? UNISWAP_V3_INIT_CODE_HASH[chainId]
      : undefined,
    tokenA: zeroForOne ? input : output,
    tokenB: zeroForOne ? output : input,
    fee: pool.feeTier,
  })
  if (
    isAddressEqual(input, output) ||
    !isAddressEqual(expectedPool, pool.address)
  ) {
    throw new Error('Pool does not match its deployment')
  }
  return { input, output, zeroForOne }
}

export function getV3QuoteParameters(
  route: V3PoolRoute,
  amountIn: bigint,
): ContractFunctionParameters<typeof directPoolQuoterAbi> {
  const { chainId, pool } = route
  const { input, output } = getV3PoolTokens(route)

  return {
    address:
      pool.deployment === 'uniswap-v3'
        ? uniswapQuoters[chainId]
        : SUSHISWAP_V3_QUOTER[chainId],
    abi: directPoolQuoterAbi,
    functionName: 'quoteExactInputSingle',
    args: [
      {
        tokenIn: input,
        tokenOut: output,
        amountIn,
        fee: pool.feeTier,
        sqrtPriceLimitX96: 0n,
      },
    ],
  }
}
