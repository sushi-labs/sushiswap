import { getTerminalTokenSecurity } from '@sushiswap/graph-client/data-api'
import { useQuery } from '@tanstack/react-query'
import { usePoolDetails } from '../pool-data-provider'

export function useTokenSecurity() {
  const { chainId, base, definition } = usePoolDetails()
  return useQuery({
    queryKey: ['terminal', 'token-security', chainId, base.address],
    queryFn: () => getTerminalTokenSecurity({ chainId, token: base.address }),
    staleTime: 30_000,
    refetchInterval: 'hook' in definition && definition.hook ? 60_000 : false,
  })
}
