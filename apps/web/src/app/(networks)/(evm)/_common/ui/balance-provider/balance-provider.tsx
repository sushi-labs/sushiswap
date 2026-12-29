'use client'

import ms from 'ms'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react'
import { NativeAddress } from 'src/lib/constants'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { LowercaseMap } from 'sushi'
import {
  type EvmAddress,
  type EvmChainId,
  erc20Abi_balanceOf,
  getEvmChainById,
  multicall3Abi_getEthBalance,
} from 'sushi/evm'
import { multicall } from 'viem/actions'
import { useConfig } from 'wagmi'
import {
  type BalanceAccountIdentity,
  isBalanceResponseCurrent,
} from './balance-request'
import { shouldRetryBalanceFetch } from './balance-retry'
import type {
  Balance,
  Provider,
  ProviderActions,
  ProviderMutations,
  ProviderState,
  TokenId,
} from './types'
import { getTokenIds, isBalanceStale } from './utils'

function getOrCreateChain(state: ProviderState, chainId: EvmChainId) {
  let chain = state.chains.get(chainId)

  if (!chain) {
    const newChain = {
      chainId,
      isFetching: false,
      failureCount: 0,
      lastError: null,
      activeTokens: new LowercaseMap<EvmAddress, number>(),
      balanceMap: new LowercaseMap<EvmAddress, Balance>(),
    }

    state.chains.set(chainId, newChain)
    chain = state.chains.get(chainId)
  }

  return chain!
}

/*
  Unsubscribing only lowers the listener count; tokens left at zero listeners,
  and their cached balances, are evicted here on the periodic sweep. An effect
  re-run unsubscribes and resubscribes back-to-back, which must be a no-op.
*/
export function pruneInactiveBalances(state: ProviderState): void {
  state.chains.forEach((chain) => {
    chain.activeTokens.forEach((listenerCount, address) => {
      if (listenerCount === 0) chain.activeTokens.delete(address)
    })
    chain.balanceMap.forEach((_, address) => {
      if (!chain.activeTokens.has(address)) chain.balanceMap.delete(address)
    })
  })
}

/*
  This reducer and the surrounding hooks have been written in mind with the fact
  that the references of sets and maps inside of the state do not change, only the
  state object itself.
*/
export function balanceReducer(
  state: ProviderState,
  action: ProviderActions,
): ProviderState {
  switch (action.type) {
    case 'INCREMENT_TOKEN': {
      const tokenIds = getTokenIds(action.payload)

      if (tokenIds.length === 0) return state

      let hasNewToken = false

      tokenIds.forEach((tokenId) => {
        const { chainId, address } = tokenId

        const chain = getOrCreateChain(state, chainId)

        const currentListenerCount = chain.activeTokens.get(address)
        if (currentListenerCount === undefined) hasNewToken = true
        chain.activeTokens.set(address, (currentListenerCount ?? 0) + 1)
      })

      // Listener counts are never rendered; a new state is only needed to
      // trigger an immediate fetch for tokens the provider isn't tracking yet.
      return hasNewToken ? { ...state } : state
    }
    case 'DECREMENT_TOKEN': {
      const tokenIds = getTokenIds(action.payload)

      if (tokenIds.length === 0) return state

      tokenIds.forEach((tokenId) => {
        const { chainId, address } = tokenId

        const chain = getOrCreateChain(state, chainId)

        const currentListenerCount = chain.activeTokens.get(address) || 0

        if (currentListenerCount === 0) return

        chain.activeTokens.set(address, currentListenerCount - 1)
      })

      // Listener counts are never rendered, and eviction happens on the sweep.
      return state
    }
    case 'UPDATE_ACCOUNT': {
      state.chains.forEach((chain) => {
        chain.balanceMap.clear()
      })

      return {
        ...state,
        account: action.payload,
      }
    }
    case 'REFRESH': {
      return {
        ...state,
      }
    }
  }
}

export const BalanceProviderContext = createContext<Provider>({} as Provider)

interface BalanceProviderContextProps {
  children: React.ReactNode
}

export function BalanceProvider({ children }: BalanceProviderContextProps) {
  const account = useAccount('evm')
  const accountIdentityRef = useRef<BalanceAccountIdentity>({
    account,
    generation: 0,
  })
  if (accountIdentityRef.current.account !== account) {
    accountIdentityRef.current = {
      account,
      generation: accountIdentityRef.current.generation + 1,
    }
  }
  const [state, dispatch] = useReducer(balanceReducer, {
    account,
    chains: new Map(),
  })

  const config = useConfig()

  const incrementToken = useCallback((tokenId: TokenId | TokenId[]) => {
    dispatch({
      type: 'INCREMENT_TOKEN',
      payload: tokenId,
    })
  }, [])

  const decrementToken = useCallback((tokenId: TokenId | TokenId[]) => {
    dispatch({
      type: 'DECREMENT_TOKEN',
      payload: tokenId,
    })
  }, [])

  const refetchChain = useCallback(
    async (chainId: EvmChainId, options?: { force?: boolean }) => {
      const chain = getOrCreateChain(state, chainId)
      if (chain.isFetching || !state.account) return
      if (
        !shouldRetryBalanceFetch({
          failureCount: chain.failureCount,
          force: options?.force ?? false,
          lastErrorAt: chain.lastError?.timestamp,
          now: Date.now(),
        })
      )
        return
      chain.isFetching = true
      const requestIdentity = {
        account: state.account,
        generation: accountIdentityRef.current.generation,
      }

      try {
        // Remove the native address from the active tokens, it will be fetched separately
        const activeTokens = Array.from(chain.activeTokens.keys()).filter(
          (address) => address !== NativeAddress,
        )

        const client = config.getClient({ chainId })

        const contracts = activeTokens.map((address) => ({
          address,
          functionName: 'balanceOf',
          args: [state.account],
          abi: erc20Abi_balanceOf as
            | typeof erc20Abi_balanceOf
            | typeof multicall3Abi_getEthBalance,
        }))

        // Multicall should be available everywhere
        // Worse case the native balance doesn't show up
        const multicallAddress =
          getEvmChainById(chainId).viemChain.contracts.multicall3.address

        if (multicallAddress) {
          contracts.push({
            address: multicallAddress,
            functionName: 'getEthBalance',
            args: [state.account],
            abi: multicall3Abi_getEthBalance,
          })
        }

        const results = await multicall(client, {
          contracts,
          allowFailure: true,
        })
        if (
          !isBalanceResponseCurrent(requestIdentity, accountIdentityRef.current)
        )
          return

        results.forEach((result, index) => {
          // Should always be set, except for the last one, which we know is the native balance
          let address = activeTokens[index]
          if (!address) {
            address = NativeAddress
          }

          if (result.status === 'failure') {
            console.warn(
              `Failed to fetch balance for ${address} on chain ${chainId}`,
            )

            const existingBalance = chain.balanceMap.get(address)

            // Keep the stale balance if it exists
            // To prevent constant refetching
            if (!existingBalance || isBalanceStale(existingBalance)) {
              chain.balanceMap.set(address, {
                amount: BigInt(-1),
                lastUpdated: Date.now(),
              })
            }
            return
          }

          chain.balanceMap.set(address, {
            amount: result.result,
            lastUpdated: Date.now(),
          })
        })

        chain.failureCount = 0
        chain.lastError = null
      } catch (error) {
        if (
          !isBalanceResponseCurrent(requestIdentity, accountIdentityRef.current)
        )
          return
        chain.failureCount += 1
        chain.lastError = {
          message: error instanceof Error ? error.message : String(error),
          timestamp: Date.now(),
        }
        console.warn(`Failed to fetch balances on chain ${chainId}`, error)
      } finally {
        chain.isFetching = false
        dispatch({
          type: 'REFRESH',
        })
      }
    },
    [state, config],
  )

  useEffect(() => {
    dispatch({
      type: 'UPDATE_ACCOUNT',
      payload: account,
    })
  }, [account])

  const updateAll = useCallback(() => {
    state.chains.forEach((_, chainId) => {
      refetchChain(chainId)
    })
  }, [state, refetchChain])

  useEffect(() => {
    document.addEventListener('focus', updateAll)

    return () => document.removeEventListener('focus', updateAll)
  }, [updateAll])

  const updateIfStaleOrMissing = useCallback(
    (chainId: EvmChainId) => {
      const chain = state.chains.get(chainId)

      if (!chain) return

      const activeTokens = Array.from(chain.activeTokens.keys())

      for (const token of activeTokens) {
        const balance = chain.balanceMap.get(token)

        if (!balance) {
          refetchChain(chainId)
          break
        }

        if (isBalanceStale(balance)) {
          refetchChain(chainId)
          break
        }
      }
    },
    [state, refetchChain],
  )

  const updateAllIfStaleOrMissing = useCallback(() => {
    pruneInactiveBalances(state)
    state.chains.forEach((_, chainId) => {
      updateIfStaleOrMissing(chainId)
    })
  }, [state, updateIfStaleOrMissing])

  useEffect(() => {
    const interval = setInterval(updateAllIfStaleOrMissing, ms('1s'))
    updateAllIfStaleOrMissing()

    return () => clearInterval(interval)
  }, [updateAllIfStaleOrMissing])

  const mutate = useMemo<ProviderMutations>(() => {
    return {
      incrementToken,
      decrementToken,
      refetchChain,
    }
  }, [incrementToken, decrementToken, refetchChain])

  return (
    <BalanceProviderContext.Provider value={{ state, mutate }}>
      {children}
    </BalanceProviderContext.Provider>
  )
}

export function useBalanceProvider() {
  const context = useContext(BalanceProviderContext)

  if (!context) {
    throw new Error('useBalanceProvider must be used within a BalanceProvider')
  }

  return context
}
