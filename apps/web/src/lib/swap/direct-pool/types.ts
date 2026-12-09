import type {
  UseEvmTradeParams,
  UseEvmTradeReturn,
} from 'src/lib/hooks/react-query/trade/types'
import type { Amount, Fraction } from 'sushi'
import type { EvmAddress, EvmChainId, EvmCurrency } from 'sushi/evm'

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

export type UseDirectPoolTradeParams = UseEvmTradeParams & {
  directPool: DirectPool | undefined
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
