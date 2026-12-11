import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import type { QueryClient } from '@tanstack/react-query'
import { getBalanceQueryKey } from '@wagmi/core/query'
import type { EvmAddress } from 'sushi/evm'
import {
  terminalPortfolioQueryKey,
  terminalTransferBalanceQueryKey,
} from './use-terminal-portfolio'

type BalanceRefreshListener = (
  chainId: TerminalChainId,
  accountKeys: ReadonlySet<string>,
) => void

const balanceRefreshListeners = new WeakMap<
  QueryClient,
  Set<BalanceRefreshListener>
>()

export function subscribeTerminalBalanceRefresh(
  queryClient: QueryClient,
  chainId: TerminalChainId,
  address: EvmAddress,
  refresh: () => void,
): () => void {
  const listeners = balanceRefreshListeners.get(queryClient) ?? new Set()
  balanceRefreshListeners.set(queryClient, listeners)
  const accountKey = address.toLowerCase()

  const listener: BalanceRefreshListener = (updatedChain, accountKeys) => {
    if (updatedChain === chainId && accountKeys.has(accountKey)) refresh()
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function refreshTerminalBalances(
  queryClient: QueryClient,
  chainId: TerminalChainId,
  addresses: readonly EvmAddress[],
): void {
  const accounts = new Map<string, EvmAddress>(
    addresses.map((address) => [address.toLowerCase(), address]),
  )

  for (const address of accounts.values()) {
    void queryClient.invalidateQueries({
      queryKey: terminalPortfolioQueryKey(chainId, address),
    })
    void queryClient.invalidateQueries({
      queryKey: terminalTransferBalanceQueryKey(chainId, address),
    })
  }
  void queryClient.invalidateQueries({
    queryKey: getBalanceQueryKey({ chainId }),
    predicate: ({ queryKey: [, options] }) =>
      options !== null &&
      typeof options === 'object' &&
      'address' in options &&
      typeof options.address === 'string' &&
      accounts.has(options.address.toLowerCase()),
  })

  const accountKeys = new Set(accounts.keys())
  for (const listener of balanceRefreshListeners.get(queryClient) ?? []) {
    listener(chainId, accountKeys)
  }
}
