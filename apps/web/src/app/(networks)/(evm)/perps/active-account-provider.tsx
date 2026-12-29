'use client'
import { useLocalStorage } from '@sushiswap/hooks'
import { usePathname } from 'next/navigation'
import {
  createContext,
  type FC,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from 'react'

import { useAccount } from 'src/lib/wallet'
import { type EvmAddress, normalizeEvmAddress } from 'sushi/evm'
import { getViewAllRouteFromPathname } from './[...viewAll]/view-all-hrefs'
import {
  type AccountType,
  type ActiveAccount,
  normalizeActiveAccount,
  reconcileActiveAccountWithWallet,
} from './active-account-state'

interface State {
  state: {
    activeAccount: ActiveAccount | null
    activeAddress: EvmAddress<'n'> | undefined
  }
  mutate: {
    setActiveAccount: (
      account: EvmAddress | null,
      accountType: AccountType,
      name: string,
    ) => void
  }
}

const ActiveAccountContext = createContext<State>({} as State)

interface ActiveAccountProviderProps {
  children: React.ReactNode
}

const ActiveAccountProvider: FC<ActiveAccountProviderProps> = ({
  children,
}) => {
  const address = useAccount('evm')
  const pathname = usePathname()
  const viewAllRoute = useMemo(
    () => getViewAllRouteFromPathname(pathname),
    [pathname],
  )
  // Select the master account, a vault, or a subaccount for trading.
  const [storedActiveAccount, _setActiveAccount] =
    useLocalStorage<ActiveAccount | null>('sushi.perps.active-account', null)
  const activeAccount = useMemo(
    () => normalizeActiveAccount(storedActiveAccount),
    [storedActiveAccount],
  )
  const activeAddress = viewAllRoute
    ? normalizeEvmAddress(viewAllRoute.address)
    : activeAccount?.address

  const setActiveAccount = useCallback(
    (account: EvmAddress | null, accountType: AccountType, name: string) => {
      if (account === null || !address) {
        _setActiveAccount(null)
      } else {
        _setActiveAccount({
          address: normalizeEvmAddress(account),
          type: accountType,
          walletAddress: address,
          name,
        })
      }
    },
    [_setActiveAccount, address],
  )

  useEffect(() => {
    const nextActiveAccount = reconcileActiveAccountWithWallet(
      activeAccount,
      address,
    )

    if (nextActiveAccount !== activeAccount) {
      setActiveAccount(
        nextActiveAccount?.address ?? null,
        nextActiveAccount?.type ?? 'master',
        nextActiveAccount?.name ?? '',
      )
    }
  }, [address, activeAccount, setActiveAccount])

  return (
    <ActiveAccountContext.Provider
      value={useMemo(() => {
        return {
          state: {
            activeAccount,
            activeAddress,
          },
          mutate: {
            setActiveAccount,
          },
        }
      }, [setActiveAccount, activeAccount, activeAddress])}
    >
      {children}
    </ActiveAccountContext.Provider>
  )
}

const useActiveAccountState = () => {
  const context = useContext(ActiveAccountContext)
  if (!context) {
    throw new Error('Hook can only be used inside ActiveAccount Context')
  }

  return context
}

export { ActiveAccountProvider, useActiveAccountState }
