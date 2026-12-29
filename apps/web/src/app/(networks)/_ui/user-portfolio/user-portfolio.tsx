'use client'

import { useIsMounted } from '@sushiswap/hooks'
import { Button, cloudinaryFetchLoader } from '@sushiswap/ui'
import { JazzIcon } from '@sushiswap/ui/icons/jazz-icon'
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

  const { open } = useSidebar()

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

  if (!address || !isMounted)
    return (
      <ConnectButton
        variant={isPerps ? 'perps-default' : 'secondary'}
        namespace={namespace}
        loading={isRestoring}
      />
    )

  return (
    <SidebarTrigger>
      <Button
        variant={isPerps ? 'perps-secondary' : 'secondary'}
        onClick={() => open()}
        className="items-center"
      >
        {avatar ? (
          <Image
            alt="ens-avatar"
            src={avatar}
            width={20}
            height={20}
            className="rounded-full"
            loader={cloudinaryFetchLoader}
          />
        ) : (
          <JazzIcon diameter={20} address={address} />
        )}
        <span className="hidden lg:block">
          {shortenAddress(getDisplayAddress(address))}
        </span>
        {walletCount > 1 ? (
          <div className="w-4 h-4 rounded-full bg-blue text-white font-medium text-[10px] flex items-center justify-center">
            +{walletCount - 1}
          </div>
        ) : null}
      </Button>
    </SidebarTrigger>
  )
}
