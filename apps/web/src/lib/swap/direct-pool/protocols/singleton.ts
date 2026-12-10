import {
  type EvmAddress,
  evmNativeAddress,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_QUOTER,
  SUSHISWAP_V4_VAULT,
} from 'sushi/evm'
import {
  encodeAbiParameters,
  encodePacked,
  type Hex,
  isAddress,
  isAddressEqual,
  keccak256,
  parseAbi,
  parseAbiParameters,
  zeroAddress,
} from 'viem'
import type { DirectPoolRoute, SingletonPoolRoute } from '../types'

const uniswapV4Manager = '0x8366a39cc670b4001a1121b8f6a443a643e40951'
const uniswapV4Quoter = '0x8dc178efb8111bb0973dd9d722ebeff267c98f94'

export const dynamicPoolFee = 0x800000

const uniswapKey =
  'address currency0, address currency1, uint24 fee, int24 tickSpacing, address hooks'
const infinityKey =
  'address currency0, address currency1, address hooks, address poolManager, uint24 fee, bytes32 parameters'

const uniswapKeyParameters = parseAbiParameters(uniswapKey)
const infinityKeyParameters = parseAbiParameters(infinityKey)

const uniswapQuoterAbi = parseAbi([
  'function quoteExactInputSingle(((address currency0, address currency1, uint24 fee, int24 tickSpacing, address hooks) poolKey, bool zeroForOne, uint128 exactAmount, bytes hookData) params) view returns (uint256 amountOut, uint256 gasEstimate)',
])
const infinityQuoterAbi = parseAbi([
  'function quoteExactInputSingle(((address currency0, address currency1, address hooks, address poolManager, uint24 fee, bytes32 parameters) poolKey, bool zeroForOne, uint128 exactAmount, bytes hookData) params) view returns (uint256 amountOut, uint256 gasEstimate)',
])

export function isSingletonRoute(
  route: DirectPoolRoute,
): route is SingletonPoolRoute {
  return 'poolId' in route.pool
}

function singletonCurrency(address: EvmAddress): EvmAddress {
  return isAddressEqual(address, evmNativeAddress) ? zeroAddress : address
}

function getPoolKey({ tokenIn, tokenOut, pool }: SingletonPoolRoute): {
  currency0: EvmAddress
  currency1: EvmAddress
  zeroForOne: boolean
  fee: number
  hooks: EvmAddress
} {
  const input = singletonCurrency(tokenIn)
  const output = singletonCurrency(tokenOut)
  const zeroForOne = input.toLowerCase() < output.toLowerCase()
  return {
    currency0: zeroForOne ? input : output,
    currency1: zeroForOne ? output : input,
    zeroForOne,
    fee: pool.feeTier,
    hooks: pool.hooks,
  }
}

export function matchesSingletonPool(swap: SingletonPoolRoute): boolean {
  const { chainId, pool, tokenIn, tokenOut } = swap
  if (
    ![pool.manager, pool.hooks, tokenIn, tokenOut].every((address) =>
      isAddress(address, { strict: false }),
    )
  )
    return false
  const { currency0, currency1, fee, hooks } = getPoolKey(swap)
  if (isAddressEqual(currency0, currency1)) return false
  if (
    !Number.isInteger(fee) ||
    fee < 0 ||
    (fee > 1_000_000 && fee !== dynamicPoolFee)
  )
    return false

  const expectedManager =
    pool.deployment === 'uniswap-v4'
      ? uniswapV4Manager
      : SUSHISWAP_V4_CL_POOL_MANAGER[chainId]
  if (!isAddressEqual(pool.manager, expectedManager)) return false

  if (
    pool.deployment === 'uniswap-v4' &&
    (!Number.isInteger(pool.tickSpacing) ||
      pool.tickSpacing < 1 ||
      pool.tickSpacing > 32767)
  )
    return false
  if (
    pool.deployment === 'sushiswap-v4' &&
    !/^0x[0-9a-f]{64}$/i.test(pool.parameters)
  )
    return false

  const key =
    pool.deployment === 'uniswap-v4'
      ? encodeAbiParameters(uniswapKeyParameters, [
          currency0,
          currency1,
          fee,
          pool.tickSpacing,
          hooks,
        ])
      : encodeAbiParameters(infinityKeyParameters, [
          currency0,
          currency1,
          hooks,
          pool.manager,
          fee,
          pool.parameters,
        ])
  return keccak256(key).toLowerCase() === pool.poolId.toLowerCase()
}

export function getSingletonQuoteParameters(
  swap: SingletonPoolRoute,
  exactAmount: bigint,
) {
  const { pool, chainId } = swap
  // Infinity's CL quoter casts exact input to int128 before negating.
  const limit = 1n << (pool.deployment === 'uniswap-v4' ? 128n : 127n)
  if (
    exactAmount <= 0n ||
    exactAmount >= limit ||
    !matchesSingletonPool(swap)
  ) {
    throw new Error('Invalid singleton pool quote')
  }

  const { zeroForOne, ...key } = getPoolKey(swap)
  const common = { zeroForOne, exactAmount, hookData: '0x' } as const
  if (pool.deployment === 'uniswap-v4') {
    return {
      address: uniswapV4Quoter,
      abi: uniswapQuoterAbi,
      functionName: 'quoteExactInputSingle',
      args: [{ ...common, poolKey: { ...key, tickSpacing: pool.tickSpacing } }],
    } as const
  }
  return {
    address: SUSHISWAP_V4_CL_QUOTER[chainId],
    abi: infinityQuoterAbi,
    functionName: 'quoteExactInputSingle',
    args: [
      {
        ...common,
        poolKey: {
          ...key,
          poolManager: pool.manager,
          parameters: pool.parameters,
        },
      },
    ],
  } as const
}

export function encodeSingletonSwap(
  swap: SingletonPoolRoute,
  recipient: EvmAddress,
): Hex {
  if (!matchesSingletonPool(swap))
    throw new Error('Pool key does not match pool')
  const { pool, tokenOut, chainId } = swap
  const { zeroForOne, fee, hooks } = getPoolKey(swap)

  // RP11 uses its Infinity CL opcode for Sushi V4, with empty hook data and zeroed diagnostics.
  return pool.deployment === 'uniswap-v4'
    ? encodePacked(
        [
          'uint8',
          'address',
          'address',
          'bool',
          'uint24',
          'int24',
          'address',
          'uint256',
          'address',
          'uint48',
        ],
        [
          6,
          pool.manager,
          tokenOut,
          zeroForOne,
          fee,
          pool.tickSpacing,
          hooks,
          0n,
          recipient,
          0,
        ],
      )
    : encodePacked(
        [
          'uint8',
          'address',
          'address',
          'bool',
          'address',
          'address',
          'uint24',
          'bytes32',
          'uint256',
          'address',
          'uint48',
        ],
        [
          13,
          tokenOut,
          SUSHISWAP_V4_VAULT[chainId],
          zeroForOne,
          hooks,
          pool.manager,
          fee,
          pool.parameters,
          0n,
          recipient,
          0,
        ],
      )
}
