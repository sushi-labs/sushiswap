import {
  type BladeChainId,
  getBladePool,
} from '@sushiswap/graph-client/data-api'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import type { EvmAddress } from 'sushi/evm'

export const getCachedBladePool = cache(function getCachedBladePool(
  chainId: BladeChainId,
  address: EvmAddress,
): ReturnType<typeof getBladePool> {
  return unstable_cache(
    async () => getBladePool({ chainId, address }),
    ['blade', 'pool', `${chainId}:${address}`],
    {
      revalidate: 15,
    },
  )()
})
