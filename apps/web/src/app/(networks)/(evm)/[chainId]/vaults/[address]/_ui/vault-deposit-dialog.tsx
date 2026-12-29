'use client'

import { Cog6ToothIcon, WalletIcon } from '@heroicons/react/24/outline'
import type { VaultV1 } from '@sushiswap/graph-client/data-api'
import { SlippageToleranceStorageKey } from '@sushiswap/hooks'
import {
  Button,
  IconButton,
  SettingsModule,
  SettingsOverlay,
} from '@sushiswap/ui'
import { useSearchParams } from 'next/navigation'
import type { ReactNode } from 'react'
import { useTokenAmountDollarValues } from 'src/lib/hooks/use-token-amount-dollar-values'
import {
  SteerPositionAdd,
  SteerPositionAddProvider,
} from 'src/lib/steer/components/steer-liquidity-management/add'
import { getDisplayAddress } from 'src/lib/wallet/get-display-address'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { type Amount, formatUSD, shortenAddress } from 'sushi'
import { type EvmChainId, type EvmCurrency, getEvmChainById } from 'sushi/evm'
import { VaultTransactionDialog } from './vault-transaction-dialog'

export interface VaultActionIdentity {
  vault: VaultV1
  title: string
  pair: string
  icon: ReactNode
}

export function VaultDepositDialog({
  vault,
  title,
  pair,
  icon,
}: VaultActionIdentity): ReactNode {
  const account = useAccount('evm')
  const address = account && getDisplayAddress(account)
  const chainName = getEvmChainById(vault.chainId).name
  const searchParams = useSearchParams()
  const open = searchParams?.get('action') === 'deposit' && !vault.isDeprecated

  function handleOpenChange(nextOpen: boolean) {
    const url = new URL(window.location.href)
    if (nextOpen) {
      url.searchParams.set('action', 'deposit')
    } else if (url.searchParams.get('action') === 'deposit') {
      url.searchParams.delete('action')
    } else {
      return
    }
    window.history.replaceState(null, '', url)
  }

  return (
    <VaultTransactionDialog
      open={open}
      onOpenChange={handleOpenChange}
      icon={icon}
      title={`Deposit into ${title}`}
      description={title === pair ? chainName : `${pair} · ${chainName}`}
      trigger={
        <Button
          size="lg"
          className="w-full md:w-44"
          disabled={vault.isDeprecated}
        >
          Deposit
        </Button>
      }
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          {address && (
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="text-muted-foreground">From</span>
              <WalletIcon aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate" title={address}>
                {shortenAddress(address)}
              </span>
            </div>
          )}
          <SettingsOverlay
            options={{
              slippageTolerance: {
                storageKey: SlippageToleranceStorageKey.AddLiquidity,
                title: 'Add Liquidity Slippage',
              },
            }}
            modules={[SettingsModule.SlippageTolerance]}
          >
            <IconButton
              size="sm"
              name="Settings"
              icon={Cog6ToothIcon}
              variant="ghost"
              className="ml-auto"
            />
          </SettingsOverlay>
        </div>
        <p className="text-sm text-muted-foreground">
          Deposit both assets into the managed pool.
        </p>
      </div>
      <SteerPositionAddProvider>
        <SteerPositionAdd
          vault={vault}
          layout="dialog"
          allowNative
          onConfirmed={() => handleOpenChange(false)}
          renderSummary={(amounts) => (
            <VaultDepositSummary
              amounts={amounts}
              chainId={vault.chainId}
              title={title}
            />
          )}
        />
      </SteerPositionAddProvider>
    </VaultTransactionDialog>
  )
}

function VaultDepositSummary({
  amounts,
  chainId,
  title,
}: {
  amounts: (Amount<EvmCurrency> | undefined)[]
  chainId: EvmChainId
  title: string
}): ReactNode {
  const values = useTokenAmountDollarValues({ chainId, amounts })
  const total = values.reduce((sum, value) => sum + value, 0)

  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
      <dt className="text-muted-foreground">Deposit value</dt>
      <dd className="text-right tabular-nums">{formatUSD(total)}</dd>
      <dt className="text-muted-foreground">You receive</dt>
      <dd className="text-right">{title} Vault Position</dd>
    </dl>
  )
}
