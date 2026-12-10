import type { TerminalDefinition } from '@sushiswap/graph-client/data-api'
import type {
  UseEvmTradeParams,
  UseEvmTradeReturn,
} from 'src/lib/hooks/react-query/trade/types'
import type { Amount, Fraction } from 'sushi'
import type {
  EvmAddress,
  EvmChainId,
  EvmCurrency,
  LaunchpadV2ChainId,
} from 'sushi/evm'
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

interface SingletonPoolIdentity {
  manager: EvmAddress
  poolId: Hex
  hooks: EvmAddress
  feeTier: number
}

export type SingletonPoolDescriptor = SingletonPoolIdentity &
  (
    | { deployment: 'uniswap-v4'; tickSpacing: number }
    | { deployment: 'sushiswap-v4'; parameters: Hex }
  )

type PoolRoute<Pool> = {
  chainId: LaunchpadV2ChainId
  pool: Pool
  tokenIn: EvmAddress
  tokenOut: EvmAddress
}

export type SingletonPoolRoute = PoolRoute<SingletonPoolDescriptor>
export type DirectPoolRoute =
  | PoolRoute<DirectPoolDescriptor>
  | SingletonPoolRoute

export type UseDirectPoolTradeParams = UseEvmTradeParams & {
  directPool: DirectPoolRoute | undefined
}

export interface CreateDirectPoolTradeParams {
  amount: Amount<EvmCurrency>
  chainId: EvmChainId
  effectiveFee: number
  estimatedGas: bigint
  fromToken: EvmCurrency
  gasPrice: bigint | null | undefined
  grossAmountOut: bigint
  nativePrice: Fraction | undefined
  slippagePercentage: string
  toToken: EvmCurrency
  tx?: UseEvmTradeReturn['tx']
}
