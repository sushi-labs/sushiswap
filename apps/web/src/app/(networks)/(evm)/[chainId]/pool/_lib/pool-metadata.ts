import type { Metadata } from 'next'
import {
  type EvmAddress,
  type EvmChainId,
  getEvmChainById,
  normalizeEvmAddress,
} from 'sushi/evm'

const poolProtocolNames = {
  v2: 'Sushi V2',
  v3: 'Sushi V3',
  blade: 'Sushi Blade',
}

export function getPoolMetadata({
  chainId,
  address,
  version,
  poolName,
}: {
  chainId: EvmChainId
  address: EvmAddress<'n'>
  version: keyof typeof poolProtocolNames
  poolName: string
}): Metadata {
  const chain = getEvmChainById(chainId)

  return {
    description: `Explore the ${poolName} liquidity pool on ${chain.name} with ${poolProtocolNames[version]}. View liquidity, trading volume and fees, and manage your position.`,
    alternates: {
      canonical: `https://www.sushi.com/${chain.key}/pool/${version}/${normalizeEvmAddress(address)}`,
    },
  }
}
