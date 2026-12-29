'use client'

import { useIsMounted } from '@sushiswap/hooks'
import {
  Button,
  classNames,
  cloudinaryFetchLoader,
  PopoverPrimitive,
} from '@sushiswap/ui'
import { JazzIcon } from '@sushiswap/ui/icons/jazz-icon'
import { WalletIcon } from '@sushiswap/ui/icons/wallet-icon'
import Image from 'next/image'
import { useMemo } from 'react'
import { useSidebar } from 'src/app/(networks)/_ui/sidebar'
import { ConnectButton } from 'src/lib/wagmi/components/connect-button'
import { useWalletConnection, type WalletNamespace } from 'src/lib/wallet'
import { getDisplayAddress } from 'src/lib/wallet/get-display-address'
import { useWallets } from 'src/lib/wallet/hooks/use-wallets'
import { type ChainId, shortenAddress } from 'sushi'
import { EvmChainId } from 'sushi/evm'
// biome-ignore lint/style/noRestrictedImports: the header shows the saved address while the wallet reconnects
import { useConnection, useEnsAvatar, useEnsName } from 'wagmi'
import { SidebarTrigger } from '../sidebar/sidebar-trigger'
import { getUserPortfolioWallet } from './get-user-portfolio-wallet'

interface UserPortfolioProps {
  selectedNetwork: ChainId | undefined
  namespace?: WalletNamespace
  isPerps?: boolean
}

export function UserPortfolio({
  selectedNetwork,
  namespace,
  isPerps,
}: UserPortfolioProps) {
  const wallets = useWallets()
  const isMounted = useIsMounted()
  const { isRestoring } = useWalletConnection()

  const wallet = getUserPortfolioWallet(wallets, selectedNetwork)

  const { address: wagmiAddress } = useConnection()

  const address = wallet?.account ?? wagmiAddress

  const { isOpen, open, close } = useSidebar()

  const { data: ensName } = useEnsName({
    chainId: EvmChainId.ETHEREUM,
    address: wagmiAddress,
  })

  const { data: avatar } = useEnsAvatar({
    name: ensName || undefined,
    chainId: EvmChainId.ETHEREUM,
  })

  const walletCount = useMemo(() => {
    if (!wallets) return 0
    return Object.values(wallets)?.filter((wallet) => wallet !== undefined)
      .length
  }, [wallets])

  return (
    <PopoverPrimitive.Anchor asChild>
      <div className="inline-flex">
        {!address || !isMounted ? (
          <ConnectButton
            appearance={isPerps ? 'perps' : undefined}
            variant={isPerps ? 'perps-default' : 'default'}
            namespace={namespace}
            loading={isRestoring}
          />
        ) : (
          <SidebarTrigger>
            <Button
              appearance={isPerps ? 'perps' : undefined}
              variant={isPerps ? 'perps-secondary' : 'ghost'}
              onClick={() => (isOpen ? close() : open())}
              className="items-center"
            >
              {avatar ? (
                <Image
                  alt="ens-avatar"
                  src={avatar}
                  width={isPerps ? 20 : 16}
                  height={isPerps ? 20 : 16}
                  className="rounded-full"
                  loader={cloudinaryFetchLoader}
                />
              ) : isPerps ? (
                <JazzIcon diameter={20} address={address} />
              ) : (
                <WalletIcon width={16} height={16} />
              )}
              <span className="hidden lg:block">
                {shortenAddress(getDisplayAddress(address))}
              </span>
              {walletCount > 1 ? (
                <div
                  className={classNames(
                    'w-4 h-4 rounded-full text-white font-medium flex items-center justify-center',
                    isPerps ? 'bg-blue text-[10px]' : 'bg-pink text-[8px]',
                  )}
                >
                  +{walletCount - 1}
                </div>
              ) : null}
            </Button>
          </SidebarTrigger>
        )}
      </div>
    </PopoverPrimitive.Anchor>
  )
}
