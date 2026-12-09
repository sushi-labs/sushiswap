import {
  isSushiSwapV4ChainId,
  type Pool,
} from '@sushiswap/graph-client/data-api'
import { type EvmChainId, SushiSwapProtocol } from 'sushi/evm'

export const POOL_PROTOCOLS = [
  SushiSwapProtocol.SUSHISWAP_V4,
  SushiSwapProtocol.SUSHISWAP_V3,
  SushiSwapProtocol.SUSHISWAP_V2,
] as const satisfies readonly Pool['protocol'][]

export function getPoolProtocols(chainId?: EvmChainId): Pool['protocol'][] {
  return POOL_PROTOCOLS.filter(
    (protocol) =>
      protocol !== SushiSwapProtocol.SUSHISWAP_V4 ||
      (chainId !== undefined && isSushiSwapV4ChainId(chainId)),
  )
}
