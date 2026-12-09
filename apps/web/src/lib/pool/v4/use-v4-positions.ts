'use client'

import {
  getV4Positions,
  isSushiSwapV4ChainId as isIndexedV4ChainId,
  type V4Position,
} from '@sushiswap/graph-client/data-api'
import {
  type QueryClient,
  type UseQueryResult,
  useQuery,
} from '@tanstack/react-query'
import { type Config, readContracts } from '@wagmi/core'
import ms from 'ms'
import {
  computeSushiSwapV4PoolId,
  type SushiSwapV4PoolKey,
} from 'src/lib/pool/v4/sdk'
import {
  type EvmAddress,
  isEvmAddress,
  PositionLibrary,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_POSITION_MANAGER,
  type SushiSwapV4ChainId,
  sushiSwapV4CLPoolManagerAbi_getFeeGrowthGlobals,
  sushiSwapV4CLPoolManagerAbi_getPoolTickInfo,
  sushiSwapV4CLPoolManagerAbi_getPosition,
  sushiSwapV4CLPoolManagerAbi_getSlot0,
  sushiSwapV4CLPositionManagerAbi_ownerOf,
  sushiSwapV4CLPositionManagerAbi_positions,
  TickLibrary,
} from 'sushi/evm'
import {
  BaseError,
  ContractFunctionRevertedError,
  isAddressEqual,
  isHash,
  toFunctionSelector,
  toHex,
} from 'viem'
import { useConfig } from 'wagmi'

/** `account`'s SushiSwap V4 position tokens, burned ones excluded. */
export function useV4Positions({
  chainId,
  account,
  enabled = true,
}: {
  chainId: SushiSwapV4ChainId | undefined
  account: EvmAddress | undefined
  enabled?: boolean
}): UseQueryResult<V4Position[]> {
  return useQuery({
    queryKey: ['useV4Positions', { chainId, account }],
    queryFn: async (): Promise<V4Position[]> => {
      if (!account || !chainId || !isIndexedV4ChainId(chainId)) return []

      const positions = await getV4Positions({ chainId, holder: account })
      return positions.filter((position) =>
        isOwnedV4Position(position, account),
      )
    },
    refetchInterval: ms('30s'),
    enabled: Boolean(
      enabled && account && chainId && isIndexedV4ChainId(chainId),
    ),
  })
}

function isOwnedV4Position(position: V4Position, account: EvmAddress): boolean {
  const { chainId, holder, pool, positionManager } = position
  return (
    holder !== null &&
    isEvmAddress(holder) &&
    isAddressEqual(holder, account) &&
    isEvmAddress(positionManager) &&
    isAddressEqual(
      positionManager,
      SUSHISWAP_V4_CL_POSITION_MANAGER[chainId],
    ) &&
    isEvmAddress(pool.poolManager) &&
    isAddressEqual(pool.poolManager, SUSHISWAP_V4_CL_POOL_MANAGER[chainId]) &&
    isHash(pool.poolId) &&
    isEvmAddress(pool.currency0) &&
    isEvmAddress(pool.currency1)
  )
}

export interface V4PositionDetails {
  tokenId: bigint
  owner: EvmAddress
  poolKey: SushiSwapV4PoolKey
  poolId: `0x${string}`
  tickLower: number
  tickUpper: number
  liquidity: bigint
}

/**
 * A position token's on-chain state; null once burned. Read from chain
 * rather than the index so it is current right after a transaction.
 */
export function useV4PositionDetails({
  chainId,
  tokenId,
  enabled = true,
}: {
  chainId: SushiSwapV4ChainId
  tokenId: bigint | undefined
  enabled?: boolean
}): UseQueryResult<V4PositionDetails | null> {
  const config = useConfig()

  return useQuery({
    queryKey: [
      'useV4PositionDetails',
      { chainId, tokenId: tokenId?.toString() },
    ],
    queryFn: async (): Promise<V4PositionDetails | null> => {
      if (tokenId === undefined) throw new Error('tokenId is required')

      return readV4PositionDetails(config, chainId, tokenId)
    },
    refetchInterval: ms('15s'),
    enabled: Boolean(enabled && tokenId !== undefined),
  })
}

export async function readV4PositionDetails(
  config: Config,
  chainId: SushiSwapV4ChainId,
  tokenId: bigint,
): Promise<V4PositionDetails | null> {
  const positionManager = SUSHISWAP_V4_CL_POSITION_MANAGER[chainId]
  const [position, owner] = await readContracts(config, {
    allowFailure: true,
    contracts: [
      {
        chainId,
        address: positionManager,
        abi: sushiSwapV4CLPositionManagerAbi_positions,
        functionName: 'positions',
        args: [tokenId],
      },
      {
        chainId,
        address: positionManager,
        abi: sushiSwapV4CLPositionManagerAbi_ownerOf,
        functionName: 'ownerOf',
        args: [tokenId],
      },
    ],
  })

  // `positions` reverts with `InvalidTokenID()` for a burned token; any
  // other failure, such as an RPC error, fails the query to retry
  if (position.status === 'failure') {
    if (isInvalidTokenIdError(position.error)) return null
    throw position.error
  }
  if (owner.status === 'failure') throw owner.error

  const [poolKey, tickLower, tickUpper, liquidity] = position.result

  return {
    tokenId,
    owner: owner.result,
    poolKey,
    poolId: computeSushiSwapV4PoolId(poolKey),
    tickLower,
    tickUpper,
    liquidity,
  }
}

const INVALID_TOKEN_ID_SELECTOR = toFunctionSelector('InvalidTokenID()')

/**
 * Whether `positions` failed because the token does not exist. viem also
 * reports some RPC errors (-32603) as reverts, so the error must match.
 */
function isInvalidTokenIdError(error: Error): boolean {
  if (!(error instanceof BaseError)) return false
  const revert = error.walk((e) => e instanceof ContractFunctionRevertedError)
  return (
    revert instanceof ContractFunctionRevertedError &&
    revert.raw?.slice(0, 10).toLowerCase() === INVALID_TOKEN_ID_SELECTOR
  )
}

export interface V4PositionFees {
  amount0: bigint
  amount1: bigint
}

/**
 * A position's uncollected fees, read from the pool manager at the latest
 * block, so they're current right after a transaction. The index reads them
 * some blocks behind the head.
 */
export function useV4PositionFees({
  chainId,
  details,
}: {
  chainId: SushiSwapV4ChainId
  details: V4PositionDetails | null | undefined
}): UseQueryResult<V4PositionFees> {
  const config = useConfig()

  return useQuery({
    queryKey: [
      'useV4PositionFees',
      { chainId, tokenId: details?.tokenId.toString() },
    ],
    queryFn: async (): Promise<V4PositionFees> => {
      if (!details) throw new Error('details are required')

      return readV4PositionFees(config, chainId, details)
    },
    refetchInterval: ms('15s'),
    enabled: Boolean(details),
  })
}

export async function readV4PositionFees(
  config: Config,
  chainId: SushiSwapV4ChainId,
  details: V4PositionDetails,
): Promise<V4PositionFees> {
  const { poolId, tickLower, tickUpper, tokenId } = details
  const address = SUSHISWAP_V4_CL_POOL_MANAGER[chainId]
  const [position, [, tickCurrent], [global0, global1], lower, upper] =
    await readContracts(config, {
      allowFailure: false,
      contracts: [
        {
          chainId,
          address,
          abi: sushiSwapV4CLPoolManagerAbi_getPosition,
          functionName: 'getPosition',
          // The position manager owns every position, salted by token ID
          args: [
            poolId,
            SUSHISWAP_V4_CL_POSITION_MANAGER[chainId],
            tickLower,
            tickUpper,
            toHex(tokenId, { size: 32 }),
          ],
        },
        {
          chainId,
          address,
          abi: sushiSwapV4CLPoolManagerAbi_getSlot0,
          functionName: 'getSlot0',
          args: [poolId],
        },
        {
          chainId,
          address,
          abi: sushiSwapV4CLPoolManagerAbi_getFeeGrowthGlobals,
          functionName: 'getFeeGrowthGlobals',
          args: [poolId],
        },
        {
          chainId,
          address,
          abi: sushiSwapV4CLPoolManagerAbi_getPoolTickInfo,
          functionName: 'getPoolTickInfo',
          args: [poolId, tickLower],
        },
        {
          chainId,
          address,
          abi: sushiSwapV4CLPoolManagerAbi_getPoolTickInfo,
          functionName: 'getPoolTickInfo',
          args: [poolId, tickUpper],
        },
      ],
    })

  const [inside0, inside1] = TickLibrary.getFeeGrowthInside(
    lower,
    upper,
    tickLower,
    tickUpper,
    tickCurrent,
    global0,
    global1,
  )
  const [amount0, amount1] = PositionLibrary.getTokensOwed(
    position.feeGrowthInside0LastX128,
    position.feeGrowthInside1LastX128,
    position.liquidity,
    inside0,
    inside1,
  )
  return { amount0, amount1 }
}

/**
 * Call once a transaction on a position confirms: any liquidity change or
 * collect claims all of its fees. Shows them as zero in the indexed
 * positions until their next refetch, and rereads the position and its fees
 * from chain.
 */
export function onV4PositionFeesCollected(
  queryClient: QueryClient,
  params: { chainId: SushiSwapV4ChainId } & (
    | { tokenId: bigint }
    | { tokenIds: readonly bigint[] }
  ),
): void {
  const { chainId } = params
  const tokenIds = new Set(
    'tokenIds' in params ? params.tokenIds : [params.tokenId],
  )
  queryClient.setQueriesData<V4Position[]>(
    { queryKey: ['useV4Positions', { chainId }] },
    (positions) =>
      positions?.map((position) =>
        tokenIds.has(position.tokenId)
          ? { ...position, pendingFees: { amount0: 0n, amount1: 0n } }
          : position,
      ),
  )
  void queryClient.invalidateQueries({
    queryKey: ['useV4PositionDetails', { chainId }],
  })
  void queryClient.invalidateQueries({
    queryKey: ['useV4PositionFees', { chainId }],
  })
}
