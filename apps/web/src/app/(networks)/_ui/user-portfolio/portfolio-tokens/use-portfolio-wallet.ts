import {
  type GetPortfolioWallet,
  getPortfolioWallet,
  type PortfolioWallet,
} from '@sushiswap/graph-client/data-api'
import { type UseQueryResult, useQuery } from '@tanstack/react-query'
import ms from 'ms'
import { ChainId } from 'sushi'
import { getPortfolioTokenTotals } from './get-portfolio-token-totals'

export function usePortfolioWallet(
  addresses: GetPortfolioWallet,
): UseQueryResult<PortfolioWallet | null> {
  return useQuery({
    queryKey: ['portfolio-wallet', addresses],
    queryFn: async () => {
      if (
        !addresses.evmAddress &&
        !addresses.svmAddress &&
        !addresses.stellarAddress
      ) {
        return null
      }

      const data = await getPortfolioWallet(addresses)
      const tokens = data.tokens.filter(
        (token) => token.chainId !== ChainId.APTOS,
      )

      return tokens.length === data.tokens.length
        ? data
        : { ...data, ...getPortfolioTokenTotals(tokens), tokens }
    },
    enabled: Boolean(
      addresses.evmAddress ?? addresses.svmAddress ?? addresses.stellarAddress,
    ),
    refetchInterval: ms('10m'),
  })
}
