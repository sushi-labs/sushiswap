'use client'

import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import { createErrorToast } from '@sushiswap/notifications'
import {
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useRef,
  useState,
} from 'react'
import { PrivyLoginCancelledError } from 'src/lib/wallet/privy/privy-login-cancelled-error'
import {
  connectPrivyEvmWallet,
  logoutPrivyRuntime,
  usePrivyRuntime,
} from 'src/lib/wallet/privy/use-privy-runtime'
import type { EvmAddress } from 'sushi/evm'
import { TerminalWalletFunding } from '../_ui/terminal-wallet-funding'

interface TerminalWallet {
  address: EvmAddress | undefined
  ready: boolean
  connecting: boolean
  connect(): void
  disconnect(): void
  openDeposit(): void
}

const TerminalWalletContext = createContext<TerminalWallet | undefined>(
  undefined,
)

export function useTerminalWallet(): TerminalWallet {
  const context = useContext(TerminalWalletContext)
  if (!context) throw new Error('Terminal wallet provider is missing')
  return context
}

export function TerminalWalletProvider({
  chainId,
  children,
}: {
  chainId: TerminalChainId
  children: ReactNode
}): ReactElement {
  const snapshot = usePrivyRuntime()
  const address = snapshot.authenticated
    ? snapshot.primaryEvmWallet?.address
    : undefined
  const fundingKey = address ? `${chainId}:${address.toLowerCase()}` : undefined
  const activeOperation = useRef(false)
  const [connecting, setConnecting] = useState(false)
  const [openDepositKey, setOpenDepositKey] = useState<string>()
  const ready =
    snapshot.hostMounted &&
    snapshot.status !== 'loading' &&
    (snapshot.status !== 'ready' ||
      !snapshot.authenticated ||
      snapshot.walletsReady)

  async function connect(): Promise<void> {
    if (activeOperation.current || address) return
    activeOperation.current = true
    setConnecting(true)
    try {
      await connectPrivyEvmWallet()
    } catch (error) {
      if (error instanceof PrivyLoginCancelledError) return
      createErrorToast('Could not connect your terminal wallet.', false)
    } finally {
      activeOperation.current = false
      setConnecting(false)
    }
  }

  async function disconnect(): Promise<void> {
    if (activeOperation.current) return
    activeOperation.current = true
    try {
      await logoutPrivyRuntime()
      setOpenDepositKey(undefined)
    } catch {
      createErrorToast('Could not sign out of Privy.', false)
    } finally {
      activeOperation.current = false
    }
  }

  return (
    <TerminalWalletContext.Provider
      value={{
        address,
        ready,
        connecting,
        connect,
        disconnect,
        openDeposit: () => setOpenDepositKey(fundingKey),
      }}
    >
      {children}
      {address && (
        <TerminalWalletFunding
          key={fundingKey}
          address={address}
          chainId={chainId}
          manualOpen={openDepositKey === fundingKey}
          onClose={() =>
            setOpenDepositKey((current) =>
              current === fundingKey ? undefined : current,
            )
          }
        />
      )}
    </TerminalWalletContext.Provider>
  )
}
