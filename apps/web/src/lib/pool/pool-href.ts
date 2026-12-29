import type { Pool, RawV4Pool } from '@sushiswap/graph-client/data-api'
import { getEvmChainById, SushiSwapProtocol } from 'sushi/evm'

const POOL_PATH_SEGMENTS = {
  [SushiSwapProtocol.SUSHISWAP_V2]: 'v2',
  [SushiSwapProtocol.SUSHISWAP_V3]: 'v3',
  [SushiSwapProtocol.SUSHISWAP_V4]: 'v4',
} as const satisfies Record<Pool['protocol'], string>

export function getPoolHref({
  chainId,
  protocol,
  address,
}: Pick<Pool | RawV4Pool, 'chainId' | 'protocol' | 'address'>): string {
  return `/${getEvmChainById(chainId).key}/pool/${POOL_PATH_SEGMENTS[protocol]}/${address}`
}
