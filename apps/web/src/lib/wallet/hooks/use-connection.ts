'use client'

import type { EvmAddress } from 'sushi/evm'
import {
  type ResolvedRegister,
  type UseConnectionReturnType as UseWagmiConnectionReturnType,
  // biome-ignore lint/style/noRestrictedImports: this wrapper is the sanctioned Wagmi connection integration
  useConnection as useWagmiConnection,
} from 'wagmi'
import { useWalletConnection } from './use-wallet-connection'

type WagmiConnection = UseWagmiConnectionReturnType<ResolvedRegister['config']>

export type UseConnectionReturnType = {
  address: EvmAddress<'n'> | undefined
  chain: WagmiConnection['chain']
  chainId: number | undefined
  connector: WagmiConnection['connector']
  isConnected: boolean
  /** Also true while a previous session is being restored after a page load. */
  isConnecting: boolean
}

/**
 * The active EVM connection.
 *
 * Wagmi exposes the persisted address while it is still reconnecting, before
 * the wallet can sign. This only reports a connection once it is live, so it
 * always agrees with `useAccount('evm')`.
 */
export function useConnection(): UseConnectionReturnType {
  const { address, isConnected, isRestoring } = useWalletConnection('evm')
  const { chain, chainId, connector, isConnecting, isReconnecting } =
    useWagmiConnection()

  return {
    address,
    chain: isConnected ? chain : undefined,
    chainId: isConnected ? chainId : undefined,
    connector: isConnected ? connector : undefined,
    isConnected,
    isConnecting: isConnecting || isReconnecting || isRestoring,
  }
}
