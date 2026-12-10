import {
  type EvmAddress,
  EvmChainId,
  type EvmCurrency,
  type LaunchpadV2ChainId,
  SUSHISWAP_V3_FACTORY_ADDRESS,
  SUSHISWAP_V3_INIT_CODE_HASH,
  SUSHISWAP_V3_QUOTER,
  UNISWAP_V3_FACTORY_ADDRESS,
  UNISWAP_V3_INIT_CODE_HASH,
} from 'sushi/evm'
import {
  encodeAbiParameters,
  encodePacked,
  getCreate2Address,
  type Hex,
  isAddressEqual,
  keccak256,
  parseAbi,
  parseAbiParameters,
} from 'viem'
import type { DirectPool, DirectPoolDescriptor } from '../types'

export const directPoolQuoterAbi = parseAbi([
  'function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96) params) view returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
])

// Uniswap's published QuoterV2 deployments, keyed by the terminal chain.
const uniswapQuoters = {
  [EvmChainId.ARC]: '0x7DfD4F31be6814D2906BDE155c3e1B146EAc1468',
  [EvmChainId.ROBINHOOD]: '0x33e885eD0Ec9bF04EcfB19341582aADCb4c8A9E7',
} as const satisfies Record<LaunchpadV2ChainId, EvmAddress>

const v3PoolSaltParameters = parseAbiParameters('address, address, uint24')

export function sortDirectPoolTokens(
  tokenA: EvmAddress,
  tokenB: EvmAddress,
): Pick<DirectPool, 'token0' | 'token1'> {
  return tokenA.toLowerCase() < tokenB.toLowerCase()
    ? { token0: tokenA, token1: tokenB }
    : { token0: tokenB, token1: tokenA }
}

export function getDirectPoolQuoteContractParameters({
  amount,
  chainId,
  pool,
  tokenIn,
  tokenOut,
}: {
  amount: bigint
  chainId: LaunchpadV2ChainId
  pool: DirectPoolDescriptor
  tokenIn: EvmAddress
  tokenOut: EvmAddress
}) {
  const isUniswap = pool.deployment === 'uniswap-v3'
  const factory = isUniswap
    ? UNISWAP_V3_FACTORY_ADDRESS[chainId]
    : SUSHISWAP_V3_FACTORY_ADDRESS[chainId]
  const bytecodeHash = isUniswap
    ? UNISWAP_V3_INIT_CODE_HASH[chainId]
    : SUSHISWAP_V3_INIT_CODE_HASH[chainId]
  // The quoter selects by pair and fee, while the swap targets pool.address.
  const { token0, token1 } = sortDirectPoolTokens(tokenIn, tokenOut)
  const salt = keccak256(
    encodeAbiParameters(v3PoolSaltParameters, [token0, token1, pool.feeTier]),
  )
  const expectedPool = getCreate2Address({ from: factory, bytecodeHash, salt })
  if (!isAddressEqual(expectedPool, pool.address))
    throw new Error('Pool does not match its deployment')

  return {
    address: isUniswap ? uniswapQuoters[chainId] : SUSHISWAP_V3_QUOTER[chainId],
    abi: directPoolQuoterAbi,
    functionName: 'quoteExactInputSingle',
    args: [
      {
        tokenIn,
        tokenOut,
        amountIn: amount,
        fee: pool.feeTier,
        sqrtPriceLimitX96: 0n,
      },
    ],
  } as const
}

export function encodeV3Route({
  fromToken,
  toToken,
  poolAddress,
  routeProcessor,
}: {
  fromToken: EvmCurrency
  toToken: EvmCurrency
  poolAddress: EvmAddress
  routeProcessor: EvmAddress
}): Hex {
  const tokenIn = fromToken.wrap().address
  const tokenOut = toToken.wrap().address
  const zeroForOne = tokenIn.toLowerCase() < tokenOut.toLowerCase() ? 1 : 0

  const routeTypes: ('uint8' | 'uint16' | 'uint40' | 'uint48' | 'address')[] = [
    'uint8',
    'uint40',
    'uint16',
  ]
  const routeValues: (number | EvmAddress)[] = [1, 0, 2]

  if (fromToken.isNative) {
    routeTypes.push(
      'uint8',
      'uint8',
      'uint16',
      'uint8',
      'uint8',
      'address',
      'address',
    )
    routeValues.push(3, 1, 65_535, 2, 1, routeProcessor, tokenIn)
  }

  routeTypes.push(
    'uint8',
    'address',
    'uint8',
    'uint16',
    'uint8',
    'address',
    'uint8',
    'address',
    'uint8',
    'uint48',
  )
  routeValues.push(
    1,
    tokenIn,
    1,
    65_535,
    1,
    poolAddress,
    zeroForOne,
    routeProcessor,
    0,
    0,
  )

  if (toToken.isNative) {
    routeTypes.push(
      'uint8',
      'address',
      'uint8',
      'uint16',
      'uint8',
      'uint8',
      'address',
    )
    routeValues.push(1, tokenOut, 1, 65_535, 2, 0, routeProcessor)
  }

  return encodePacked(routeTypes, routeValues)
}
