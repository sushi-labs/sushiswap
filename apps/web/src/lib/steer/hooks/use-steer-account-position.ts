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
  const vaultCount = vaultIds?.length
  const canRead = Boolean(enabled && account && vaultCount)
  const {
    data: accountBalances,
    isError: isAccountBalancesError,
    isLoading: isAccountBalancesLoading,
    queryKey: accountBalancesQueryKey,
  } = useReadContracts({
    contracts:
      account && vaultIds
        ? getBalanceOfsContracts({ account, vaultIds })
        : undefined,
    query: {
      enabled: canRead,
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
    isError: isTotalSuppliesError,
    isLoading: isTotalSuppliesLoading,
    queryKey: totalSuppliesQueryKey,
  } = useReadContracts({
    contracts: vaultIds ? getTotalSuppliesContracts({ vaultIds }) : undefined,
    query: {
      enabled: Boolean(enabled && vaultCount),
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
    isError: isVaultReservesError,
    isLoading: isVaultReservesInitialLoading,
    queryKey: vaultReservesQueryKey,
  } = useReadContracts({
    contracts: vaultIds ? getVaultsReservesContracts({ vaultIds }) : undefined,
    query: {
      enabled: Boolean(enabled && vaultCount),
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

  const refetch = useCallback(async (): Promise<void> => {
    if (!canRead) return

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
  }, [canRead, queryClient, queryKeys])

  const { data, hasIncompleteReads } = useMemo(() => {
    if (enabled && account && vaultCount === 0) {
      return { data: [], hasIncompleteReads: false }
    }

    if (!accountBalances || !totalSupplies || !vaultReserves) {
      return { data: undefined, hasIncompleteReads: false }
    }

    const data = getAccountPositions({
      accountBalances,
      totalSupplies,
      vaultReserves,
    })

    return {
      data,
      hasIncompleteReads:
        accountBalances.length !== vaultCount ||
        accountBalances.some(
          ({ vaultId, balance }) =>
            balance > 0n && !data.some(({ id }) => id === vaultId),
        ),
    }
  }, [
    account,
    accountBalances,
    enabled,
    totalSupplies,
    vaultCount,
    vaultReserves,
  ])

  return {
    data,
    refetch,
    isError:
      isAccountBalancesError ||
      isTotalSuppliesError ||
      isVaultReservesError ||
      hasIncompleteReads,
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
