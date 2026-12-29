import type { EvmAddress, EvmChainId } from 'sushi/evm'
import type { StellarAccountAddress, StellarChainId } from 'sushi/stellar'
import type { SvmAddress, SvmChainId } from 'sushi/svm'

export type WalletNamespace = 'evm' | 'svm' | 'stellar'

export type WalletLoginMethod = 'email' | 'twitter'

export type WalletAddressFor<
  TChainId extends EvmChainId | SvmChainId | StellarChainId,
> = TChainId extends EvmChainId
  ? EvmAddress<'n'>
  : TChainId extends StellarChainId
    ? StellarAccountAddress
    : SvmAddress

export type WalletNamespaceFor<
  TChainId extends EvmChainId | SvmChainId | StellarChainId,
> = TChainId extends EvmChainId
  ? 'evm'
  : TChainId extends SvmChainId
    ? 'svm'
    : TChainId extends StellarChainId
      ? 'stellar'
      : never

export type ChainIdForNamespace<TNamespace extends WalletNamespace> =
  TNamespace extends 'evm'
    ? EvmChainId
    : TNamespace extends 'svm'
      ? SvmChainId
      : TNamespace extends 'stellar'
        ? StellarChainId
        : never

export interface Wallet {
  id: string
  /** Canonical connection shared by multiple login-method entries. */
  connectionId?: string
  namespace: WalletNamespace
  name: string
  icon: string
  adapterId: string
  loginMethod?: WalletLoginMethod
  url?: string
  uid?: string
}

export interface WalletConnectorConfig {
  recommended: Wallet[]
  other: Wallet[]
  all: Wallet[]
}

export interface WalletWithState extends Wallet {
  isInstalled: boolean
  isAvailable: boolean
  isRecent: boolean
}

export interface WalletConnection<
  TChainId extends EvmChainId | SvmChainId | StellarChainId =
    | EvmChainId
    | SvmChainId
    | StellarChainId,
> {
  id: string
  name: string
  namespace: WalletNamespaceFor<TChainId>
  account: WalletAddressFor<TChainId>
  icon?: string
  chainId: TChainId
}

export interface NamespaceContext<
  TChainId extends EvmChainId | SvmChainId | StellarChainId,
> {
  isConnected: boolean
  account: AddressFor<TChainId> | undefined
  connect: (wallet: Wallet) => Promise<void>
  disconnect: (wallet?: Wallet) => Promise<void>
}

export type WalletConnectAction = 'connect' | 'switch' | 'select-namespace'
