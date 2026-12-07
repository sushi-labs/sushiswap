import {
  type GetPortfolioActivity,
  getPortfolioActivity,
  type PortfolioActivity,
} from '@sushiswap/graph-client/data-api'
import {
  type InfiniteData,
  type UseInfiniteQueryResult,
  useInfiniteQuery,
} from '@tanstack/react-query'
import ms from 'ms'

export type PortfolioActivityWallets = GetPortfolioActivity['wallets']

export interface PortfolioActivityState {
  query: UseInfiniteQueryResult<InfiniteData<PortfolioActivity>>
  hasWallet: boolean
}

export function usePortfolioActivity(
  wallets: PortfolioActivityWallets,
  first: number,
): PortfolioActivityState {
  const hasWallet = Boolean(
    wallets.evmAddress || wallets.svmAddress || wallets.stellarAddress,
  )
  const query = useInfiniteQuery({
    queryKey: ['portfolio-activity', wallets, first],
    queryFn: ({ pageParam }: { pageParam: GetPortfolioActivity['after'] }) =>
      getPortfolioActivity({ wallets, first, after: pageParam }),
    initialPageParam: null,
    getNextPageParam: (
      { pageInfo },
      _pages,
      _pageParam,
      pageParams: GetPortfolioActivity['after'][],
    ): GetPortfolioActivity['after'] => {
      const { hasNextPage, endCursor } = pageInfo
      if (
        hasNextPage &&
        endCursor !== null &&
        !pageParams.includes(endCursor)
      ) {
        return endCursor
      }
    },
    enabled: hasWallet,
    staleTime: ms('1m'),
  })

  return { query, hasWallet }
}
