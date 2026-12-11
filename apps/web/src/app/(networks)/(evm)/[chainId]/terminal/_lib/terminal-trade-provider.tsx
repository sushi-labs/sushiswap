'use client'

import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import { useQueryClient } from '@tanstack/react-query'
import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
} from 'react'
import { type EvmAddress, isEvmAddressEqual } from 'sushi/evm'
import { useConfig, WagmiContext } from 'wagmi'
import {
  BalanceProvider,
  useBalanceProvider,
} from '~evm/_common/ui/balance-provider/balance-provider'
import { subscribeTerminalBalanceRefresh } from './terminal-balance-refresh'
import { createTerminalTradeConfig } from './terminal-trade-config'
import { useTerminalWallet } from './terminal-wallet-provider'

export function TerminalTradeProvider({
  chainId,
  children,
}: {
  chainId: TerminalChainId
  children: ReactNode
}): ReactNode {
  const readClient = useConfig().getClient({ chainId })
  const { address } = useTerminalWallet()
  const config = useMemo(
    () => createTerminalTradeConfig(readClient, chainId, address),
    [readClient, chainId, address],
  )

  return (
    <WagmiContext.Provider value={config}>
      <BalanceProvider>
        {address && (
          <RefreshTradeBalances chainId={chainId} address={address} />
        )}
        {children}
      </BalanceProvider>
    </WagmiContext.Provider>
  )
}

function RefreshTradeBalances({
  chainId,
  address,
}: {
  chainId: TerminalChainId
  address: EvmAddress
}): null {
  const queryClient = useQueryClient()
  const {
    state,
    mutate: { refetchChain },
  } = useBalanceProvider()
  const pendingRefresh = useRef(false)

  const refresh = useEffectEvent(() => {
    if (
      !pendingRefresh.current ||
      !state.account ||
      !isEvmAddressEqual(state.account, address) ||
      state.chains.get(chainId)?.isFetching
    ) {
      return
    }

    pendingRefresh.current = false
    void refetchChain(chainId, { force: true })
  })

  useEffect(() => {
    const unsubscribe = subscribeTerminalBalanceRefresh(
      queryClient,
      chainId,
      address,
      () => {
        pendingRefresh.current = true
        refresh()
      },
    )
    return () => {
      pendingRefresh.current = false
      unsubscribe()
    }
  }, [queryClient, chainId, address])

  // An in-flight read may have started before the transaction confirmed.
  // Keep the refresh queued until that read settles.
  useEffect(() => {
    if (!state.chains.get(chainId)?.isFetching) refresh()
  }, [state, chainId])

  return null
}
