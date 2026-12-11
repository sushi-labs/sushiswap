'use client'

import { isPrivyEvmConnector } from 'src/lib/wallet/privy/privy-evm-connector'
import { type EvmAddress, isEvmAddressEqual } from 'sushi/evm'
import { type UseConnectionReturnType, useConnection } from 'wagmi'

export function useTerminalExternalWallet(
  terminalAddress: EvmAddress,
): Extract<UseConnectionReturnType, { status: 'connected' }> | undefined {
  const connection = useConnection()
  return connection.status === 'connected' &&
    !isPrivyEvmConnector(connection.connector) &&
    !isEvmAddressEqual(connection.address, terminalAddress)
    ? connection
    : undefined
}
