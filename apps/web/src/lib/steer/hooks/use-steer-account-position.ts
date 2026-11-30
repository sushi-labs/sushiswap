import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { useWatchByInterval } from 'src/lib/wagmi/hooks/watch/use-watch-by-interval'
import type { EvmID } from 'sushi/evm'
import type { Address } from 'viem'
import { useReadContracts } from 'wagmi'
import {
  getBalanceOfsContracts,
  getBalanceOfsSelect,
  getVaultsReservesContracts,
  getVaultsReservesSelect,
} from '../fetchers'
import {
  getAccountPositions,
  getTotalSuppliesContracts,
  getTotalSuppliesSelect,
} from '../utils'

interface UseSteerAccountPositions {
  account: Address | undefined
  vaultIds: EvmID[] | undefined
  enabled?: boolean
}

export type SteerAccountPosition = ReturnType<typeof getAccountPositions>[0]

export const useSteerAccountPositions = ({
  vaultIds,
  account,
  enabled = true,
}: UseSteerAccountPositions) => {
  const queryClient = useQueryClient()
  const {
    data: accountBalances,
    isLoading: isAccountBalancesLoading,
    queryKey: accountBalancesQueryKey,
  } = useReadContracts({
    contracts:
      account && vaultIds
        ? getBalanceOfsContracts({ account, vaultIds })
        : undefined,
    query: {
      enabled: Boolean(enabled && account && vaultIds),
      select: (results) => {
        return results.flatMap((res, i) => {
          if (typeof res.result === 'undefined') return []
          return getBalanceOfsSelect(vaultIds![i], res.result)
        })
      },
    },
  })

  const {
    data: totalSupplies,
    isLoading: isTotalSuppliesLoading,
    queryKey: totalSuppliesQueryKey,
  } = useReadContracts({
    contracts: vaultIds ? getTotalSuppliesContracts({ vaultIds }) : undefined,
    query: {
      enabled: Boolean(enabled && vaultIds),
      select: (results) => {
        return results.flatMap((res, i) => {
          if (typeof res.result === 'undefined') return []
          return getTotalSuppliesSelect(vaultIds![i], res.result)
        })
      },
    },
  })

  const {
    data: vaultReserves,
    isLoading: isVaultReservesInitialLoading,
    queryKey: vaultReservesQueryKey,
  } = useReadContracts({
    contracts: vaultIds ? getVaultsReservesContracts({ vaultIds }) : undefined,
    query: {
      enabled: Boolean(enabled && vaultIds),
      select: (results) => {
        return results.flatMap((res, i) => {
          if (typeof res.result === 'undefined') return []
          return getVaultsReservesSelect(vaultIds![i], res.result)
        })
      },
    },
  })

  const queryKeys = useMemo(
    () => [
      accountBalancesQueryKey,
      totalSuppliesQueryKey,
      vaultReservesQueryKey,
    ],
    [accountBalancesQueryKey, totalSuppliesQueryKey, vaultReservesQueryKey],
  )
  useWatchByInterval({ keys: queryKeys, interval: 10_000 })

  const canRefetch = Boolean(enabled && account && vaultIds?.length)
  const refetch = useCallback(async (): Promise<void> => {
    if (!canRefetch) return

    // The position card can be unmounted when a deposit confirms.
    await Promise.all(
      queryKeys.map((queryKey) =>
        queryClient.invalidateQueries({
          queryKey,
          exact: true,
          refetchType: 'all',
        }),
      ),
    )
  }, [canRefetch, queryClient, queryKeys])

  const data = useMemo(() => {
    if (!accountBalances || !totalSupplies || !vaultReserves) return undefined

    const positions = getAccountPositions({
      accountBalances,
      totalSupplies,
      vaultReserves,
    })

    return positions
  }, [accountBalances, totalSupplies, vaultReserves])

  return {
    data,
    refetch,
    isLoading:
      isAccountBalancesLoading ||
      isTotalSuppliesLoading ||
      isVaultReservesInitialLoading,
  }
}

interface UseSteerAccountPosition {
  account: Address | undefined
  vaultId: EvmID | undefined
  enabled?: boolean
}

export const useSteerAccountPosition = ({
  vaultId,
  account,
  enabled = true,
}: UseSteerAccountPosition) => {
  const query = useSteerAccountPositions({
    vaultIds: vaultId ? [vaultId] : undefined,
    account,
    enabled,
  })

  return useMemo(() => {
    return {
      ...query,
      data: query.data?.[0],
    }
  }, [query])
}
