'use client'

import { ArrowDownIcon } from '@heroicons/react/24/outline'
import type { GetPortfolioWallet } from '@sushiswap/graph-client/data-api'
import {
  Button,
  ClipboardController,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@sushiswap/ui'
import { type ReactElement, useRef, useState } from 'react'
import { SidebarView, useSidebar } from 'src/app/(networks)/_ui/sidebar'
import type { WalletNamespace } from 'src/lib/wallet'
import { getAddress } from 'viem'
import { WalletAddressQrCode } from './wallet-address-qr-code'

const RECEIVE_NETWORKS = [
  { id: 'evmAddress', label: 'EVM', namespace: 'evm' },
  { id: 'svmAddress', label: 'Solana', namespace: 'svm' },
  { id: 'stellarAddress', label: 'Stellar', namespace: 'stellar' },
] as const

export function PortfolioReceiveDialog({
  wallets,
}: {
  wallets: GetPortfolioWallet
}): ReactElement {
  const { open: openSidebar } = useSidebar()
  const [open, setOpen] = useState(false)
  const [selectedNetwork, setSelectedNetwork] = useState<string>()
  const pendingNamespace = useRef<WalletNamespace>(undefined)
  const activeNetwork =
    selectedNetwork ??
    RECEIVE_NETWORKS.find(({ id }) => wallets[id])?.id ??
    'evmAddress'

  function connectWallet(namespace: WalletNamespace): void {
    pendingNamespace.current = namespace
    setOpen(false)
  }

  function openWalletPicker(): void {
    const namespace = pendingNamespace.current
    if (!namespace) return

    // Wait for Receive's modal focus trap to release before opening the picker.
    pendingNamespace.current = undefined
    openSidebar(SidebarView.Connect, { namespace, closeOnConnect: true })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          icon={ArrowDownIcon}
          iconProps={{ className: 'text-pink' }}
          className="flex-1 lg:min-w-28 lg:flex-none"
        >
          Receive
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-1rem)] !max-w-[480px] overflow-y-auto"
        onCloseAutoFocus={openWalletPicker}
      >
        <DialogHeader>
          <DialogTitle>Receive tokens</DialogTitle>
          <DialogDescription>
            Scan the QR code or copy the address for the sender&apos;s network.
          </DialogDescription>
        </DialogHeader>
        <Tabs value={activeNetwork} onValueChange={setSelectedNetwork}>
          <TabsList aria-label="Wallet network" className="w-full">
            {RECEIVE_NETWORKS.map(({ id, label }) => (
              <TabsTrigger key={id} value={id} className="flex-1">
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {RECEIVE_NETWORKS.map(({ id, label, namespace }) => {
            const address =
              id === 'evmAddress' && wallets.evmAddress
                ? getAddress(wallets.evmAddress)
                : wallets[id]

            if (!address) {
              return (
                <TabsContent key={id} value={id} className="!mt-4">
                  <div className="flex flex-col items-center gap-3 py-6 text-center">
                    <p className="text-sm text-muted-foreground">
                      Connect a wallet to get your {label} receive address.
                    </p>
                    <Button onClick={() => connectWallet(namespace)}>
                      Connect {label} wallet
                    </Button>
                  </div>
                </TabsContent>
              )
            }

            return (
              <TabsContent key={id} value={id} className="!mt-4 space-y-4">
                <WalletAddressQrCode address={address} label={label} />
                <div className="flex items-center gap-3 rounded-xl border border-accent p-3">
                  <span className="min-w-0 flex-1 break-all text-xs text-muted-foreground">
                    {address}
                  </span>
                  <ClipboardController key={address} hideTooltip>
                    {({ isCopied, setCopied }) => (
                      <Button
                        size="sm"
                        variant="outline"
                        className="shrink-0"
                        onClick={() => setCopied(address)}
                      >
                        <span aria-live="polite">
                          {isCopied ? 'Copied' : 'Copy'}
                        </span>
                      </Button>
                    )}
                  </ClipboardController>
                </div>
              </TabsContent>
            )
          })}
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
