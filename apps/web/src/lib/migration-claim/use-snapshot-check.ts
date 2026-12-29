import { getSnapshotCheck } from '@sushiswap/graph-client/migration-claim'
import { useQuery } from '@tanstack/react-query'
import type { EvmAddress } from 'sushi/evm'
import { getAddress } from 'viem'

export const useSnapshotCheck = ({ address }: { address?: EvmAddress }) => {
  return useQuery({
    queryKey: ['useSnapshotCheck', address],
    queryFn: async () => {
      if (!address) throw new Error('No address provided')
      // This API has always been queried with the checksummed address
      return await getSnapshotCheck({ address: getAddress(address) })
    },

    enabled: Boolean(address),
  })
}
