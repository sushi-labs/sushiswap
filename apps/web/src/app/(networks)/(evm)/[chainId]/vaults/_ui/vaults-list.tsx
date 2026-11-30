'use client'

import type { SmartPoolChainId } from '@sushiswap/graph-client/data-api'
import { Card, SkeletonBox } from '@sushiswap/ui'
import { type ReactElement, useMemo } from 'react'
import { useRobinhoodStockTokens } from 'src/lib/robinhood/use-robinhood-stock-tokens'
import { useSmartPools } from 'src/lib/steer/hooks'
import { EvmChainId } from 'sushi/evm'
import { matchesVaultSearch } from '../_lib/vaults'
import { VaultCard } from './vault-card'

const GRID_CLASS_NAME = 'grid gap-0 md:gap-4 lg:grid-cols-2'

export function VaultsList({
  chainId,
  search,
}: {
  chainId: SmartPoolChainId
  search: string
}): ReactElement {
  const { data, isLoading, isError } = useSmartPools({ chainId })
  const { data: stockTokens } = useRobinhoodStockTokens(
    data?.some((vault) => vault.chainId === EvmChainId.ROBINHOOD) ?? false,
  )
  const vaults = useMemo(
    () =>
      data
        ?.filter(
          (vault) => vault.isEnabled && matchesVaultSearch(vault, search),
        )
        .sort((a, b) => b.vaultLiquidityUSD - a.vaultLiquidityUSD) ?? [],
    [data, search],
  )

  if (isLoading) {
    return (
      <div
        className={GRID_CLASS_NAME}
        role="status"
        aria-label="Loading vaults"
        aria-busy
      >
        {new Array(6).fill(0).map((_, id) => (
          <SkeletonBox key={id} className="my-1 h-20 md:my-0 md:h-28" />
        ))}
      </div>
    )
  }

  if ((isError && !data) || !vaults.length) {
    return (
      <Card
        className="px-4 py-8 text-center text-sm text-muted-foreground"
        role="status"
      >
        {isError && !data ? 'Unable to load vaults.' : 'No vaults found.'}
      </Card>
    )
  }

  return (
    <div className={`${GRID_CLASS_NAME} max-md:border-t max-md:border-accent`}>
      {vaults.map((vault) => (
        <VaultCard key={vault.id} vault={vault} stockTokens={stockTokens} />
      ))}
    </div>
  )
}
