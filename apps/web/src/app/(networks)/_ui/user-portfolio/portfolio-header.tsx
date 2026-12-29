'use client'

import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  DocumentDuplicateIcon,
  KeyIcon,
  PlusIcon,
  PowerIcon,
} from '@heroicons/react/24/outline'
import {
  Cog6ToothIcon,
  PlusCircleIcon,
  UserCircleIcon,
} from '@heroicons/react/24/solid'
import { ArrowLeftIcon } from '@heroicons/react-v1/solid'
import { createErrorToast } from '@sushiswap/notifications'
import {
  Badge,
  Button,
  ClipboardController,
  IconButton,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SkeletonBox,
  SkeletonCircle,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  useBreakpoint,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { SushiLiteIcon } from '@sushiswap/ui/icons/sushi-lite-icon'
import { SwitchIcon } from '@sushiswap/ui/icons/switch-icon'
import { type ReactNode, useCallback, useMemo, useState } from 'react'
import { SidebarView, useSidebar } from 'src/app/(networks)/_ui/sidebar'
import { useSecondaryButtonVariant } from 'src/lib/ui/network-page-styles'
import type { WalletConnection, WalletNamespace } from 'src/lib/wallet'
import { DisconnectWalletButton } from 'src/lib/wallet/components/disconnect-wallet-button'
import {
  ENABLED_WALLET_NAMESPACES,
  getNameFromNamespace,
} from 'src/lib/wallet/config'
import { getDisplayAddress } from 'src/lib/wallet/get-display-address'
import { usePrivyEmbeddedWallet } from 'src/lib/wallet/hooks/use-privy-embedded'
import { useWallets } from 'src/lib/wallet/hooks/use-wallets'
import { usePrivyRuntime } from 'src/lib/wallet/privy/use-privy-runtime'
import { getChainById, shortenAddress } from 'sushi'
import { EvmChainId } from 'sushi/evm'
import type { StellarChainId } from 'sushi/stellar'
import type { SvmChainId } from 'sushi/svm'
import { useEnsName } from 'wagmi'

export const PortfolioHeader = () => {
  const wallets = useWallets()
  const walletCount = useMemo(() => {
    if (!wallets) return 0
    return Object.values(wallets)?.filter((wallet) => wallet !== undefined)
      .length
  }, [wallets])
  return (
    <div className="flex justify-between px-6 pt-4 pb-2">
      {walletCount > 1 ? (
        <ConnectedWalletsPopover
          evm={wallets.evm}
          svm={wallets.svm}
          stellar={wallets.stellar}
        />
      ) : (
        <ConnectedWalletInfo
          wallet={wallets.evm ?? wallets.svm ?? wallets.stellar}
        />
      )}
    </div>
  )
}

const ConnectedWalletInfo = ({
  wallet,
}: {
  wallet: WalletConnection | undefined
}) => {
  const { setView, close } = useSidebar()
  const secondaryButtonVariant = useSecondaryButtonVariant()

  const { data: ensName, isLoading: isENSNameLoading } = useEnsName({
    chainId: EvmChainId.ETHEREUM,
    address: wallet?.account as `0x${string}`,
    query: {
      enabled: Boolean(wallet?.namespace === 'evm'),
    },
  })

  const namespacesToConnectTo = useMemo(() => {
    if (!wallet) return []
    const otherNamespaces = ENABLED_WALLET_NAMESPACES.filter(
      (namespace) => namespace !== wallet.namespace,
    )
    return otherNamespaces
  }, [wallet])

  const { isSm } = useBreakpoint('sm')

  const utilButtonSize = isSm ? 'xs' : 'sm'

  return (
    <div className="relative flex w-full flex-col">
      <div className="flex min-w-0 flex-col items-start gap-3">
        <IconButton
          size="xs"
          variant={secondaryButtonVariant}
          onClick={close}
          icon={ArrowLeftIcon}
          className="absolute -left-2 top-2 block sm:hidden"
          name="Back"
        />
        <div className="shrink-0 ml-7 sm:ml-0">
          {wallet ? (
            <Badge
              position="bottom-right"
              className="!-bottom-0.5 !-right-0.5"
              badgeContent={
                wallet.icon ? (
                  <img
                    src={wallet.icon.trim()}
                    width="16"
                    height="16"
                    className="rounded-sm"
                    alt={wallet.name}
                  />
                ) : (
                  <UserCircleIcon
                    width={16}
                    height={16}
                    className="text-muted-foreground"
                  />
                )
              }
            >
              <div className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-gradient-to-b from-[#27B0E6] via-[#C26BB3] to-[#FA52A0]">
                <SushiLiteIcon width={38} height={35} className="text-white" />
              </div>
            </Badge>
          ) : (
            <SkeletonCircle radius={52} />
          )}
        </div>
        <div className="flex min-w-0 max-w-full flex-col justify-center gap-1">
          {!wallet?.account || isENSNameLoading ? (
            <SkeletonBox className="h-5 w-28" />
          ) : ensName ? (
            <div className="text-base font-medium leading-6 cursor-default truncate">
              {ensName}
            </div>
          ) : (
            <div className="sr-only">
              {shortenAddress(getDisplayAddress(wallet.account))}
            </div>
          )}
          {!wallet?.account ? (
            <SkeletonBox className="h-3 w-24" />
          ) : (
            <ClipboardController hideTooltip>
              {({ setCopied, isCopied }) => (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        asChild
                        variant="blank"
                        onClick={() =>
                          setCopied(getDisplayAddress(wallet.account))
                        }
                        className="flex !text-base !font-normal !justify-start items-center gap-2 !p-0 !h-6 !min-h-6 leading-6 [&>svg]:text-muted-foreground"
                      >
                        {shortenAddress(getDisplayAddress(wallet.account))}
                        {isCopied ? (
                          <CheckIcon className="w-3.5 h-3.5" />
                        ) : (
                          <DocumentDuplicateIcon className="w-3.5 h-3.5 opacity-50" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <p>{isCopied ? 'Copied!' : 'Copy Address'}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </ClipboardController>
          )}
        </div>
      </div>
      <div className="absolute top-2 right-0 flex gap-2 justify-end items-center [&>button]:!h-8 [&>button]:!w-8 [&>button]:!min-h-8 [&>button]:!min-w-8 [&>button>svg]:!h-5 [&>button>svg]:!w-5">
        <IconButton
          size={utilButtonSize}
          variant="ghost"
          icon={Cog6ToothIcon}
          onClick={() => setView(SidebarView.Settings)}
          description="Settings"
          name="Settings"
          tabIndex={-1}
        />
        <ExportPrivateKeyButton wallet={wallet} size={utilButtonSize} />
        <DisconnectWalletButton
          onSuccess={() => {
            if (wallet?.namespace === 'stellar') {
              setView(SidebarView.Connect, {
                namespace: 'stellar',
              })
            }
          }}
          namespace={wallet?.namespace ?? 'evm'}
          asChild
        >
          <IconButton
            size={utilButtonSize}
            variant="ghost"
            icon={PowerIcon}
            description="Disconnect"
            name="Disconnect"
            tabIndex={-1}
          />
        </DisconnectWalletButton>
        <ConnectMoreWallets namespacesToConnectTo={namespacesToConnectTo}>
          <Button
            fullWidth
            variant="ghost"
            icon={SwitchIcon}
            className="!justify-start"
            onClick={() =>
              setView(SidebarView.Connect, {
                action: 'switch',
                namespace:
                  wallet?.namespace === 'stellar' ? 'stellar' : undefined,
              })
            }
          >
            Switch Wallet
          </Button>
        </ConnectMoreWallets>
      </div>
    </div>
  )
}

function ExportPrivateKeyButton({
  wallet,
  size,
}: {
  wallet: WalletConnection | undefined
  size: 'xs' | 'sm'
}) {
  const privyEvmWallet = usePrivyEmbeddedWallet('evm')
  const privySvmWallet = usePrivyEmbeddedWallet('svm')
  const { operations: privyOperations } = usePrivyRuntime()
  const [isExporting, setIsExporting] = useState(false)

  const isPrivyEmbeddedWallet = useMemo(() => {
    if (wallet?.namespace === 'evm') {
      return (
        wallet.account.toLowerCase() === privyEvmWallet?.address.toLowerCase()
      )
    }
    if (wallet?.namespace === 'svm') {
      return wallet.account === privySvmWallet?.address
    }
    return false
  }, [wallet, privyEvmWallet, privySvmWallet])

  const handleExportPrivateKey = useCallback(async () => {
    setIsExporting(true)

    try {
      if (wallet?.namespace === 'evm' && privyEvmWallet) {
        await privyOperations?.exportEvmWallet(privyEvmWallet.address)
      } else if (wallet?.namespace === 'svm' && privySvmWallet) {
        await privyOperations?.exportSvmWallet(privySvmWallet.address)
      }
    } catch (error) {
      createErrorToast(
        error instanceof Error ? error.message : 'Failed to export private key',
        false,
      )
    } finally {
      setIsExporting(false)
    }
  }, [wallet, privyEvmWallet, privySvmWallet, privyOperations])

  if (!isPrivyEmbeddedWallet) return null

  return (
    <IconButton
      size={size}
      variant="ghost"
      icon={KeyIcon}
      onClick={handleExportPrivateKey}
      disabled={isExporting}
      description="Export Private Key"
      name="Export Private Key"
      tabIndex={-1}
    />
  )
}

const ConnectMoreWallets = ({
  namespacesToConnectTo,
  children,
}: {
  namespacesToConnectTo: WalletNamespace[]
  children?: ReactNode
}) => {
  const { isSm } = useBreakpoint('sm')
  const { setView } = useSidebar()

  const utilButtonSize = isSm ? 'xs' : 'sm'
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton
          size={utilButtonSize}
          variant="ghost"
          icon={PlusCircleIcon}
          description="Wallet Options"
          name="Wallet Options"
          tabIndex={-1}
        />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="!p-2"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="flex flex-col gap-2">
          {namespacesToConnectTo?.map((namespace) => (
            <Button
              key={namespace}
              fullWidth
              variant="ghost"
              icon={PlusIcon}
              className="!justify-start"
              onClick={() =>
                setView(SidebarView.Connect, {
                  namespace: namespace,
                })
              }
            >
              Connect {getNameFromNamespace(namespace)} Wallet
            </Button>
          ))}
          {children}
        </div>
      </PopoverContent>
    </Popover>
  )
}

const ConnectedWalletsPopover = ({
  evm,
  svm,
  stellar,
}: {
  evm?: WalletConnection<EvmChainId>
  svm?: WalletConnection<SvmChainId>
  stellar?: WalletConnection<StellarChainId>
}) => {
  const { setView, close } = useSidebar()
  const secondaryButtonVariant = useSecondaryButtonVariant()

  const { data: ensName } = useEnsName({
    chainId: EvmChainId.ETHEREUM,
    address: evm?.account,
  })

  const [isOpen, setIsOpen] = useState(false)

  const wallets = useMemo(
    () => [
      ...(evm ? [{ wallet: evm, displayName: ensName ?? undefined }] : []),
      ...(svm ? [{ wallet: svm }] : []),
      ...(stellar ? [{ wallet: stellar }] : []),
    ],
    [evm, ensName, svm, stellar],
  )

  const namespacesToConnectTo = useMemo(() => {
    const connectedNamespaces = wallets?.map(({ wallet }) => wallet.namespace)
    const otherNamespaces = ENABLED_WALLET_NAMESPACES.filter(
      (namespace) => !connectedNamespaces.includes(namespace),
    )
    return otherNamespaces
  }, [wallets])

  return (
    <div className="relative flex w-full justify-between items-start">
      <IconButton
        size="xs"
        variant={secondaryButtonVariant}
        onClick={close}
        icon={ArrowLeftIcon}
        className="absolute -left-2 top-2 block sm:hidden"
        name="Back"
      />
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger>
          <div className="flex flex-col gap-3 items-start">
            <div className="ml-7 sm:ml-0">
              <div className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-gradient-to-b from-[#27B0E6] via-[#C26BB3] to-[#FA52A0]">
                <SushiLiteIcon width={38} height={35} className="text-white" />
              </div>
            </div>
            <span className="flex items-center gap-2 text-base leading-6 font-normal">
              Wallets
              {isOpen ? (
                <ChevronUpIcon className="w-3 stroke-2" />
              ) : (
                <ChevronDownIcon className="w-3 stroke-2" />
              )}
            </span>
          </div>
        </PopoverTrigger>

        <PopoverContent align="start" className="w-[280px] cursor-default">
          <div className="flex flex-col gap-3">
            <div className="text-muted-foreground text-sm font-medium">
              Connected
            </div>

            {wallets.map(({ wallet, displayName }) => (
              <div
                key={wallet.namespace}
                className="flex justify-between items-center"
              >
                <div className="flex gap-2 items-center">
                  <NetworkIcon
                    chainId={wallet.chainId}
                    width={28}
                    height={28}
                  />
                  <div className="flex flex-col">
                    <span className="text-sm leading-tight">
                      {displayName ??
                        shortenAddress(getDisplayAddress(wallet.account))}
                    </span>
                    <span className="text-muted-foreground text-xs leading-none">
                      {getChainById(wallet.chainId).name}
                    </span>
                  </div>
                </div>

                <div className="flex gap-0.5 items-center">
                  <ClipboardController hideTooltip>
                    {({ setCopied, isCopied }) => (
                      <IconButton
                        size="xs"
                        variant="ghost"
                        icon={isCopied ? CheckIcon : DocumentDuplicateIcon}
                        onClick={() =>
                          setCopied(getDisplayAddress(wallet.account))
                        }
                        description={isCopied ? 'Copied!' : 'Copy Address'}
                        name="Copy"
                        tabIndex={-1}
                      />
                    )}
                  </ClipboardController>

                  <ExportPrivateKeyButton wallet={wallet} size="xs" />

                  <DisconnectWalletButton namespace={wallet.namespace} asChild>
                    <IconButton
                      size="xs"
                      variant="ghost"
                      icon={PowerIcon}
                      description="Disconnect"
                      name="Disconnect"
                      tabIndex={-1}
                    />
                  </DisconnectWalletButton>

                  <IconButton
                    size="xs"
                    variant="ghost"
                    icon={SwitchIcon}
                    description="Switch Wallet"
                    name="Switch Wallet"
                    tabIndex={-1}
                    onClick={() =>
                      setView(SidebarView.Connect, {
                        action: 'switch',
                        namespace: wallet.namespace,
                      })
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>
      <div className="flex items-center gap-2 pt-2 [&>button]:!h-8 [&>button]:!w-8 [&>button]:!min-h-8 [&>button]:!min-w-8 [&>button>svg]:!h-5 [&>button>svg]:!w-5">
        <IconButton
          className="p-1 !bg-transparent"
          size="xs"
          icon={Cog6ToothIcon}
          onClick={() => setView(SidebarView.Settings)}
          description="Settings"
          name="Settings"
          variant="ghost"
        />
        {namespacesToConnectTo?.length ? (
          <ConnectMoreWallets namespacesToConnectTo={namespacesToConnectTo} />
        ) : null}
      </div>
    </div>
  )
}
