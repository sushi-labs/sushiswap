'use client'

import {
  type GetGlobalSearch,
  GLOBAL_SEARCH_MAX_RESULTS,
  type GlobalSearchResult,
  getGlobalSearch,
} from '@sushiswap/graph-client/data-api'
import {
  type InfiniteData,
  type UseInfiniteQueryResult,
  useInfiniteQuery,
} from '@tanstack/react-query'

type UseGlobalSearch = GetGlobalSearch & { enabled?: boolean }

export function useGlobalSearch({
  query = '',
  chainIds,
  type = 'ALL',
  first = 6,
  enabled = true,
}: UseGlobalSearch = {}): UseInfiniteQueryResult<
  InfiniteData<GlobalSearchResult>
> {
  const search = { query: query.trim(), chainIds, type }

  return useInfiniteQuery({
    queryKey: ['global-search', { ...search, first }],
    queryFn: ({ pageParam, signal }) =>
      getGlobalSearch({ ...search, first: pageParam }, { signal }),
    initialPageParam: first,
    getNextPageParam: ({ tokens, pools }, _pages, lastFirst) => {
      if (!search.query || lastFirst >= GLOBAL_SEARCH_MAX_RESULTS) {
        return undefined
      }

      const hasMoreTokens = type !== 'POOLS' && tokens.length >= lastFirst
      const hasMorePools = type !== 'TOKENS' && pools.length >= lastFirst

      if (hasMoreTokens || hasMorePools) {
        return Math.min(lastFirst + first, GLOBAL_SEARCH_MAX_RESULTS)
      }
    },
    // Each request returns the complete result prefix up to its limit.
    maxPages: 1,
    enabled,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
  })
}
