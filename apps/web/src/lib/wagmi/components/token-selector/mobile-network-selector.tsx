'use client'

import { ArrowLeftIcon, XMarkIcon } from '@heroicons/react/24/solid'
import {
  Badge,
  Button,
  classNames,
  DialogHeader,
  DialogPrimitive,
  DialogTitle,
  IconButton,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { useState } from 'react'
import { getNetworkName } from 'src/lib/network'
import { useSecondaryButtonVariant } from 'src/lib/ui/network-page-styles'
import { useChainIds } from 'src/lib/wallet/hooks/use-chain-ids'
import type { EvmChainId } from 'sushi/evm'
import type { StellarChainId } from 'sushi/stellar'
import type { SvmChainId } from 'sushi/svm'
import { useTokenSelectorTheme } from './token-selector-theme'

interface MobileNetworkSelector<
  TChainId extends EvmChainId | SvmChainId | StellarChainId,
> {
  networks: readonly TChainId[]
  onSelect: (chainId: TChainId) => void
  selectedNetwork: TChainId
}

export function MobileNetworkSelector<
  TChainId extends EvmChainId | SvmChainId | StellarChainId,
>({ networks, selectedNetwork, onSelect }: MobileNetworkSelector<TChainId>) {
  const theme = useTokenSelectorTheme()
  const secondaryButtonVariant = useSecondaryButtonVariant()
  const buttonVariant =
    theme === 'perps' ? 'perps-secondary' : secondaryButtonVariant
  const [open, setOpen] = useState(false)

  const chainIds = useChainIds()

  return (
    <>
      <div className="flex flex-wrap gap-3">
        {networks.slice(0, 4).map((network) => (
          <Button
            key={network}
            className={classNames(
              selectedNetwork === network
                ? 'border-blue'
                : 'border-transparent',
              'border !w-12 !h-12',
            )}
            variant={buttonVariant}
            onClick={() => onSelect(network)}
          >
            <Badge
              position="bottom-right"
              badgeContent={
                <div
                  className={classNames(
                    'rounded-full w-2 h-2 mr-0.5 mb-0.5',
                    chainIds?.includes(network) && 'bg-green',
                  )}
                />
              }
            >
              <NetworkIcon chainId={network} width={32} height={32} />
            </Badge>
          </Button>
        ))}
        <Button
          className="!w-12 !h-12"
          variant={buttonVariant}
          onClick={() => setOpen(true)}
        >
          +{networks.length - 4}
        </Button>
      </div>
      {open ? (
        <div
          className={classNames(
            'absolute inset-0 z-20 rounded-t-2xl p-6',
            theme === 'perps'
              ? 'bg-perps-background text-perps-muted'
              : 'bg-gray-100 dark:bg-slate-800',
          )}
        >
          <DialogPrimitive.Close asChild className="absolute top-6 right-6">
            <IconButton icon={XMarkIcon} name="Close" variant={buttonVariant} />
          </DialogPrimitive.Close>
          <div className="flex flex-col gap-4 h-full">
            <DialogHeader>
              <DialogTitle className="flex gap-2 items-center">
                <IconButton
                  size="sm"
                  onClick={() => setOpen(false)}
                  icon={ArrowLeftIcon}
                  name="Back"
                  variant="ghost"
                />
                <span className="text-xl">Select a chain</span>
              </DialogTitle>
            </DialogHeader>
            <div className="overflow-y-auto">
              {networks.map((network) => (
                <Button
                  key={network}
                  className="flex items-center !justify-normal gap-3 !h-16 !px-2 !py-5"
                  fullWidth
                  variant="ghost"
                  onClick={() => {
                    onSelect(network)
                    setOpen(false)
                  }}
                >
                  <Badge
                    position="bottom-right"
                    badgeContent={
                      <div
                        className={classNames(
                          'rounded-full w-2 h-2 mr-0.5 mb-0.5',
                          chainIds?.includes(network) && 'bg-green',
                        )}
                      />
                    }
                  >
                    <NetworkIcon chainId={network} width={28} height={28} />
                  </Badge>
                  <span>{getNetworkName(network)}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
