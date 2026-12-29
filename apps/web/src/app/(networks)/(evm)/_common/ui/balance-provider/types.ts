import type { LowercaseMap } from 'sushi'
import type { EvmAddress, EvmChainId, EvmID } from 'sushi/evm'
import type { StellarChainId } from 'sushi/stellar'
import type { SvmChainId } from 'sushi/svm'

export interface Balance {
  amount: bigint
  lastUpdated: number
}

type ListenerCount = number

export interface ProviderChainState {
  chainId: EvmChainId

  isFetching: boolean
  failureCount: number
  lastError: {
    message: string
    timestamp: number
  } | null

  activeTokens: LowercaseMap<EvmAddress, ListenerCount>
  balanceMap: LowercaseMap<EvmAddress, Balance>
}

export interface ProviderState {
  account: EvmAddress | undefined
  chains: Map<EvmChainId, ProviderChainState>
}

export type TokenId = EvmID | { address: EvmAddress; chainId: EvmChainId }

export interface ProviderMutations {
  incrementToken: (tokenId: TokenId | TokenId[]) => void
  decrementToken: (tokenId: TokenId | TokenId[]) => void

  refetchChain: (
    chainId: EvmChainId,
    options?: { force?: boolean },
  ) => Promise<void>
}

export interface Provider {
  state: ProviderState
  mutate: ProviderMutations
}

export type ProviderActionIncrementToken = {
  type: 'INCREMENT_TOKEN'
  payload: TokenId | TokenId[]
}

export type ProviderActionDecrementToken = {
  type: 'DECREMENT_TOKEN'
  payload: TokenId | TokenId[]
}

export type ProviderActionUpdateAccount = {
  type: 'UPDATE_ACCOUNT'
  payload: EvmAddress | undefined
}

export type ProviderActionRefresh = {
  type: 'REFRESH'
}

export type ProviderActions =
  | ProviderActionIncrementToken
  | ProviderActionDecrementToken
  | ProviderActionUpdateAccount
  | ProviderActionRefresh

export type BalanceChainId = EvmChainId | SvmChainId | StellarChainId

export type UseBalancesReturn<TChainId extends BalanceChainId> =
  | {
      data: undefined
      isError: boolean
      isLoading: boolean
      isFetching: boolean
    }
  | {
      data: ReadonlyMap<AddressFor<TChainId>, bigint>
      isError: boolean
      isLoading: boolean
      isFetching: boolean
    }
