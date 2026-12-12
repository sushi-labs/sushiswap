import type { TerminalDefinition } from '@sushiswap/graph-client/data-api'
import type { UseEvmTradeParams } from 'src/lib/hooks/react-query/trade/types'
import type { EvmAddress, LaunchpadV2ChainId } from 'sushi/evm'
import type { Hex } from 'viem'

export const directPoolDeployments = ['sushiswap-v3', 'uniswap-v3'] as const
export type DirectPoolDeployment = (typeof directPoolDeployments)[number]

export interface DirectPoolDescriptor {
  deployment: DirectPoolDeployment
  address: EvmAddress
  feeTier: number
}

export type DirectPool = DirectPoolDescriptor & {
  token0: EvmAddress
  token1: EvmAddress
}

export type DirectPoolHint = DirectPool | TerminalDefinition

export type SingletonPoolDescriptor = {
  manager: EvmAddress
  poolId: Hex
  hooks: EvmAddress
  feeTier: number
} & (
  | { deployment: 'uniswap-v4'; tickSpacing: number }
  | { deployment: 'sushiswap-v4'; parameters: Hex }
)

// Routes keep the user's native currency. Each protocol maps it to its pool key.
type PoolRoute<Pool> = {
  chainId: LaunchpadV2ChainId
  pool: Pool
  tokenIn: EvmAddress
  tokenOut: EvmAddress
}

export type V3PoolRoute = PoolRoute<DirectPoolDescriptor>
export type SingletonPoolRoute = PoolRoute<SingletonPoolDescriptor>
export type DirectPoolRoute = V3PoolRoute | SingletonPoolRoute

export interface DirectPoolQuote {
  amountOut: bigint
  gasEstimate: bigint
}

export type UseDirectPoolTradeParams = UseEvmTradeParams & {
  sender: EvmAddress | undefined
  fee: number
  directPool: DirectPoolRoute | undefined
}
