'use client'

import {
  getBladePoolBuckets,
  getV2PoolBuckets,
  getV3PoolBuckets,
  getV4PoolBuckets,
  isSushiSwapV4ChainId,
  type V3PoolBuckets as PoolBuckets,
} from '@sushiswap/graph-client/data-api'
import {
  keepPreviousData,
  type UseQueryResult,
  useQuery,
} from '@tanstack/react-query'
import ms from 'ms'
import {
  type EvmAddress,
  type EvmChainId,
  isBladeChainId,
  isSushiSwapV2ChainId,
  isSushiSwapV3ChainId,
  SushiSwapProtocol,
} from 'sushi/evm'

interface UsePoolGraphDataParams {
  poolAddress: EvmAddress
  chainId: EvmChainId
  protocol: SushiSwapProtocol
  enabled?: boolean
}

async function getPoolBuckets(
  protocol: SushiSwapProtocol,
  chainId: EvmChainId,
  poolAddress: EvmAddress,
): Promise<PoolBuckets> {
  if (
    protocol === SushiSwapProtocol.SUSHISWAP_V2 &&
    isSushiSwapV2ChainId(chainId)
  ) {
    return getV2PoolBuckets({
      chainId,
      address: poolAddress,
    })
  }

  if (
    protocol === SushiSwapProtocol.SUSHISWAP_V3 &&
    isSushiSwapV3ChainId(chainId)
  ) {
    return getV3PoolBuckets({
      chainId,
      address: poolAddress,
    })
  }

  if (
    protocol === SushiSwapProtocol.SUSHISWAP_V4 &&
    isSushiSwapV4ChainId(chainId)
  ) {
    return getV4PoolBuckets({
      chainId,
      poolId: poolAddress,
    })
  }

  if (protocol === SushiSwapProtocol.BLADE && isBladeChainId(chainId)) {
    return getBladePoolBuckets({
      chainId,
      address: poolAddress,
    })
  }

  return {
    dayBuckets: [],
    hourBuckets: [],
  }
}

export function usePoolGraphData({
  poolAddress,
  chainId,
  protocol,
  enabled = true,
}: UsePoolGraphDataParams): UseQueryResult<PoolBuckets> {
  return useQuery({
    queryKey: ['usePoolGraphData', { poolAddress, chainId, protocol }],
    queryFn: () => getPoolBuckets(protocol, chainId, poolAddress),
    placeholderData: keepPreviousData,
    staleTime: 0,
    gcTime: ms('1h'),
    enabled: Boolean(poolAddress && chainId && enabled),
  })
}
