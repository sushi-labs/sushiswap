'use client'

import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import type { VaultV1 } from '@sushiswap/graph-client/data-api'
import {
  LinkInternal,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import { useRobinhoodStockTokens } from 'src/lib/robinhood/use-robinhood-stock-tokens'
import { formatPercent } from 'sushi'
import {
  getVaultIdentity,
  getVaultsHref,
  isRobinhoodVault,
} from '../../_lib/vaults'
import { VaultIdentityIcon } from '../../_ui/vault-identity-icon'
import { VaultBalance } from './vault-balance'
import { VaultDepositDialog } from './vault-deposit-dialog'

export function VaultDetail({
  vault,
  apr,
  overview,
}: {
  vault: VaultV1
  apr: number
  overview: ReactNode
}): ReactElement {
  const { data: stockTokens } = useRobinhoodStockTokens(isRobinhoodVault(vault))
  const identity = getVaultIdentity(vault, stockTokens)
  const { pair, title, subtitle } = identity
  const actionIdentity = {
    vault,
    title,
    pair,
    icon: <VaultIdentityIcon identity={identity} iconSize={24} />,
  }

  return (
    <div className="flex flex-col gap-5 md:gap-7">
      <LinkInternal
        href={getVaultsHref(vault.chainId)}
        className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        All Vaults
      </LinkInternal>
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-3 md:gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center md:size-[68px]">
            <VaultIdentityIcon identity={identity} iconSize={30} />
          </div>
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-semibold tracking-tight md:text-4xl">
              {title}
            </h1>
            <p className="mt-0.5 break-words text-sm text-muted-foreground md:text-base">
              {subtitle}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 items-center gap-3 md:flex md:gap-6">
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground md:text-sm">
              Est. APR
            </div>
            <div className="break-words text-xl tabular-nums md:text-3xl">
              {formatPercent(apr)}
            </div>
          </div>
          <VaultDepositDialog {...actionIdentity} />
        </div>
      </header>
      {vault.isDeprecated && (
        <p className="rounded-xl border border-accent bg-secondary px-4 py-3 text-sm text-muted-foreground">
          This vault is deprecated. You can still withdraw an existing deposit.
        </p>
      )}
      <Tabs defaultValue="overview" className="min-w-0">
        <TabsList variant="underline" aria-label="Vault details">
          <TabsTrigger
            value="overview"
            variant="underline"
            className="text-sm md:text-base"
          >
            Overview
          </TabsTrigger>
          <TabsTrigger
            value="balance"
            variant="underline"
            className="text-sm md:text-base"
          >
            Your Balance
          </TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-4 md:mt-6">
          {overview}
        </TabsContent>
        <TabsContent value="balance" className="mt-4 md:mt-6 max-w-lg">
          <VaultBalance {...actionIdentity} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
