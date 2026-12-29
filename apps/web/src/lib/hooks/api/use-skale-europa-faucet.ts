'use client'

import { useQuery } from '@tanstack/react-query'
import { createConfig, getBalance } from '@wagmi/core'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import { type EvmAddress, EvmChainId } from 'sushi/evm'
import { publicWagmiConfig } from '../../wagmi/config/public'

const MAX_BALANCE_AMOUNT = 100000000000n // '0.0000001'

export const useSkaleEuropaFaucet = () => {
  const { address, chainId } = useConnection()

  return useQuery({
    queryKey: ['useSkaleEuropaFaucet', address],
    queryFn: async () => {
      const config = createConfig(publicWagmiConfig)

      const balance = await getBalance(config, {
        chainId: EvmChainId.SKALE_EUROPA,
        address: address as EvmAddress,
      })

      if (balance.value > MAX_BALANCE_AMOUNT) return false

      const response = await fetch(`/api/faucet/skale-europa/${address}`)

      const json = await response.json()

      if (json.status !== 200) {
        throw new Error(json)
      }

      return true
    },
    staleTime: Number.POSITIVE_INFINITY,
    enabled: Boolean(chainId === EvmChainId.SKALE_EUROPA && address),
  })
}
