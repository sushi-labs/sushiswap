'use client'

import { SmartPoolChainIds } from '@sushiswap/graph-client/data-api'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { getPublicClient } from '@wagmi/core'
import ms from 'ms'
import { useMemo } from 'react'
import type { EvmAddress } from 'sushi/evm'
import { useConfig } from 'wagmi'
import { useMultiChainPrices } from '~evm/_common/ui/price-provider/price-provider/use-multi-chain-prices'
import { getOwnedSteerVaultPositions } from '../fetchers/get-owned-steer-vault-positions'
import { smartPoolsQueryOptions } from './use-smart-pools'
import { extendSteerAccountPositions } from './use-steer-account-positions-extended'

type MultiChainSteerVaultPositions = {
  positions: ReturnType<typeof extendSteerAccountPositions>
  isLoading: boolean
  isPricing: boolean
  isPartial: boolean
  hasResults: boolean
}

export function useMultiChainSteerVaultPositions(
  account: EvmAddress,
): MultiChainSteerVaultPositions {
  const config = useConfig()
  const queryClient = useQueryClient()
  const results = useQueries({
    queries: SmartPoolChainIds.map((chainId) => ({
      queryKey: ['steer-vault-positions', { account, chainId }],
      queryFn: async () => {
        const vaults = await queryClient.fetchQuery(
          smartPoolsQueryOptions({ chainId }),
        )
        const client = getPublicClient(config, { chainId })
        if (!client) throw new Error(`Vault network ${chainId} is unavailable`)

        const balances = await getOwnedSteerVaultPositions({
          client,
          account,
          vaultIds: vaults.map(({ id }) => id),
        })

        return { chainId, vaults, ...balances }
      },
      refetchInterval: ms('10s'),
      staleTime: ms('10s'),
    })),
    combine: (queries) => ({
      data: queries.flatMap(({ data }) => (data ? [data] : [])),
      isLoading: queries.some(({ isPending }) => isPending),
      isPartial: queries.some(
        ({ isError, data }) => isError || Boolean(data?.isPartial),
      ),
    }),
  })

  const pricedChainIds = useMemo(
    () =>
      results.data.flatMap(({ chainId, positions }) =>
        positions.length ? [chainId] : [],
      ),
    [results.data],
  )
  const { data: prices, isLoading: isPricesLoading } = useMultiChainPrices({
    chainIds: pricedChainIds,
  })

  return {
    positions: results.data.flatMap(({ chainId, positions, vaults }) =>
      extendSteerAccountPositions(positions, vaults, prices.get(chainId)),
    ),
    isLoading: results.isLoading,
    isPricing: isPricesLoading,
    isPartial: results.isPartial,
    hasResults: results.data.length > 0,
  }
}
