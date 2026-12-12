import {
  type EvmAddress,
  evmNativeAddress,
  isEvmAddress,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_QUOTER,
  SUSHISWAP_V4_VAULT,
  sushiSwapV4CLQuoterAbi_quoteExactInputSingle,
} from 'sushi/evm'
import {
  type ContractFunctionParameters,
  concatHex,
  encodeAbiParameters,
  encodePacked,
  type Hex,
  isAddressEqual,
  isHash,
  keccak256,
  maxInt16,
  maxInt128,
  maxUint128,
  parseAbi,
  zeroAddress,
} from 'viem'
import type { DirectPoolRoute, SingletonPoolRoute } from '../types'

const uniswapV4Manager = '0x8366a39cc670b4001a1121b8f6a443a643e40951'
const uniswapV4Quoter = '0x8dc178efb8111bb0973dd9d722ebeff267c98f94'

export const dynamicPoolFee = 0x800000

const uniswapQuoterAbi = parseAbi([
  'function quoteExactInputSingle(((address currency0, address currency1, uint24 fee, int24 tickSpacing, address hooks) poolKey, bool zeroForOne, uint128 exactAmount, bytes hookData) params) view returns (uint256 amountOut, uint256 gasEstimate)',
])
// The quoter is nonpayable on-chain. We only simulate it via readContract.
const infinityQuoterAbi = [
  {
    ...sushiSwapV4CLQuoterAbi_quoteExactInputSingle[0],
    stateMutability: 'view',
  },
] as const

export function isSingletonRoute(
  route: DirectPoolRoute,
): route is SingletonPoolRoute {
  return 'poolId' in route.pool
}

function singletonCurrency(address: EvmAddress): EvmAddress {
  return isAddressEqual(address, evmNativeAddress) ? zeroAddress : address
}

type SingletonQuote =
  | ContractFunctionParameters<typeof uniswapQuoterAbi>
  | ContractFunctionParameters<typeof infinityQuoterAbi>

// Hash the very same tuple that will be sent to the quoter.
export function getSingletonKey({
  chainId,
  pool,
  tokenIn,
  tokenOut,
}: SingletonPoolRoute):
  | {
      poolKey: SingletonQuote['args'][0]['poolKey']
      zeroForOne: boolean
    }
  | undefined {
  const { manager, hooks, feeTier: fee, poolId } = pool
  if (
    ![manager, hooks, tokenIn, tokenOut].every(isEvmAddress) ||
    !isHash(poolId) ||
    !Number.isInteger(fee) ||
    fee < 0 ||
    (fee > 1_000_000 && fee !== dynamicPoolFee)
  )
    return

  const input = singletonCurrency(tokenIn)
  const output = singletonCurrency(tokenOut)
  if (isAddressEqual(input, output)) return
  const zeroForOne = input.toLowerCase() < output.toLowerCase()
  const common = {
    currency0: zeroForOne ? input : output,
    currency1: zeroForOne ? output : input,
    fee,
    hooks,
  }
  if (pool.deployment === 'uniswap-v4') {
    const { tickSpacing } = pool
    if (
      !isAddressEqual(manager, uniswapV4Manager) ||
      !Number.isInteger(tickSpacing) ||
      tickSpacing < 1 ||
      tickSpacing > Number(maxInt16)
    )
      return
    const poolKey = { ...common, tickSpacing }
    const key = encodeAbiParameters(
      [uniswapQuoterAbi[0].inputs[0].components[0]],
      [poolKey],
    )
    if (keccak256(key) === poolId.toLowerCase()) return { poolKey, zeroForOne }
    return
  }

  if (
    !isAddressEqual(manager, SUSHISWAP_V4_CL_POOL_MANAGER[chainId]) ||
    !isHash(pool.parameters)
  )
    return
  const poolKey = {
    ...common,
    poolManager: manager,
    parameters: pool.parameters,
  }
  const key = encodeAbiParameters(
    [infinityQuoterAbi[0].inputs[0].components[0]],
    [poolKey],
  )
  if (keccak256(key) === poolId.toLowerCase()) return { poolKey, zeroForOne }
}

export function getSingletonQuoteParameters(
  swap: SingletonPoolRoute,
  exactAmount: bigint,
): SingletonQuote {
  const key = getSingletonKey(swap)
  // Infinity's CL quoter casts exact input to int128 before negating.
  const maxAmount =
    swap.pool.deployment === 'uniswap-v4' ? maxUint128 : maxInt128
  if (!key || exactAmount <= 0n || exactAmount > maxAmount) {
    throw new Error('Invalid singleton pool quote')
  }

  const { poolKey, zeroForOne } = key
  const common = { zeroForOne, exactAmount, hookData: '0x' } as const
  if ('tickSpacing' in poolKey) {
    return {
      address: uniswapV4Quoter,
      abi: uniswapQuoterAbi,
      functionName: 'quoteExactInputSingle',
      args: [{ ...common, poolKey }],
    }
  }
  return {
    address: SUSHISWAP_V4_CL_QUOTER[swap.chainId],
    abi: infinityQuoterAbi,
    functionName: 'quoteExactInputSingle',
    args: [{ ...common, poolKey }],
  }
}

export function encodeSingletonSwap(
  swap: SingletonPoolRoute,
  recipient: EvmAddress,
): Hex {
  const key = getSingletonKey(swap)
  if (!key) throw new Error('Pool key does not match pool')
  const { pool, tokenOut, chainId } = swap
  const {
    zeroForOne,
    poolKey: { fee, hooks },
  } = key

  // RP11 uses the Infinity CL opcode for Sushi V4.
  const hop =
    pool.deployment === 'uniswap-v4'
      ? encodePacked(
          ['uint8', 'address', 'address', 'bool', 'uint24', 'int24', 'address'],
          [6, pool.manager, tokenOut, zeroForOne, fee, pool.tickSpacing, hooks],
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
          ],
        )
  // Both opcodes take empty hook data and zeroed diagnostics.
  return concatHex([
    hop,
    encodePacked(['uint256', 'address', 'uint48'], [0n, recipient, 0]),
  ])
}
