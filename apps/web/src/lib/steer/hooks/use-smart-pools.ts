'use client'

import {
  type GetSmartPools,
  getSmartPools,
} from '@sushiswap/graph-client/data-api'
import { queryOptions, useQuery } from '@tanstack/react-query'

export function smartPoolsQueryOptions(args: GetSmartPools, enabled = true) {
  return queryOptions({
    queryKey: ['smart-pools', args],
    queryFn: () => getSmartPools(args),
    enabled: Boolean(enabled && args.chainId),
  })
}

export function useSmartPools(args: GetSmartPools, shouldFetch = true) {
  return useQuery(smartPoolsQueryOptions(args, shouldFetch))
}
