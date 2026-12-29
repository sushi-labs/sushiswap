'use client'

import type { SmartPoolChainId } from '@sushiswap/graph-client/data-api'
import { useIsMounted } from '@sushiswap/hooks'
import {
  Card,
  CardHeader,
  CardTitle,
  DataTableSortMenu,
  ResponsiveDataTable,
} from '@sushiswap/ui'
import { flexRender, type Row, type SortingState } from '@tanstack/react-table'
import Link from 'next/link'
import { type ReactNode, useMemo, useState } from 'react'
import {
  type SteerAccountPositionExtended,
  useSteerAccountPositionsExtended,
} from 'src/lib/steer/hooks'
import { ConnectButton } from 'src/lib/wagmi/components/connect-button'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import type { EvmAddress } from 'sushi/evm'
import { getVaultHref, matchesVaultSearch } from '../_lib/vaults'
import {
  VAULT_POSITION_COLUMNS,
  VAULT_POSITION_METRIC_COLUMNS,
  VaultPositionActions,
  VaultPositionPool,
} from './vaults-portfolio-columns'

const SORT_OPTIONS = [
  { id: 'tvl', label: 'TVL' },
  { id: 'positionSize', label: 'Position Value' },
  { id: 'totalApr1d', label: 'Est. APR' },
]

interface VaultsPortfolioProps {
  chainId: SmartPoolChainId
  search: string
}

function getPositionHref(position: SteerAccountPositionExtended): string {
  return getVaultHref(position.vault)
}

function renderMobilePosition(
  row: Row<SteerAccountPositionExtended>,
): ReactNode {
  return (
    <Card variant="outline" className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <Link href={getPositionHref(row.original)} className="min-w-0">
          <VaultPositionPool position={row.original} />
        </Link>
        <VaultPositionActions position={row.original} />
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {row.getVisibleCells().map((cell) => (
          <div key={cell.id} className="flex flex-col gap-1">
            <dt className="text-xs text-muted-foreground">
              {typeof cell.column.columnDef.header === 'string'
                ? cell.column.columnDef.header
                : null}
            </dt>
            <dd className="text-sm font-medium">
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

export function VaultsPortfolio({
  chainId,
  search,
}: VaultsPortfolioProps): ReactNode {
  const address = useAccount('evm')
  const isMounted = useIsMounted()

  if (isMounted && address) {
    return (
      <ConnectedVaultsPortfolio
        account={address}
        chainId={chainId}
        search={search}
      />
    )
  }

  return (
    <VaultsPortfolioCard>
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-accent bg-secondary p-4 text-center lg:rounded-none lg:border-x-0 lg:border-b-0 lg:py-8">
        <p className="text-sm text-muted-foreground">
          Connect your wallet to view your vault positions.
        </p>
        <ConnectButton namespace="evm" size="sm" variant="default" />
      </div>
    </VaultsPortfolioCard>
  )
}

function ConnectedVaultsPortfolio({
  account,
  chainId,
  search,
}: VaultsPortfolioProps & { account: EvmAddress }): ReactNode {
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'positionSize', desc: true },
  ])
  const {
    data: positions,
    isError,
    isLoading,
  } = useSteerAccountPositionsExtended({ account, chainId })

  const data = useMemo(
    () =>
      positions?.filter(({ vault }) => matchesVaultSearch(vault, search)) ?? [],
    [positions, search],
  )

  if (isError && !isLoading && !positions?.length) {
    return (
      <VaultsPortfolioCard>
        <p
          className="p-4 text-center text-sm text-muted-foreground"
          role="status"
        >
          Unable to load vault positions.
        </p>
      </VaultsPortfolioCard>
    )
  }

  return (
    <VaultsPortfolioCard
      actions={
        data.length > 1 && (
          <DataTableSortMenu
            buttonVariant="ghost"
            label="vault positions"
            options={SORT_OPTIONS}
            sorting={sorting}
            onSortingChange={setSorting}
            className="lg:hidden"
          />
        )
      }
    >
      <ResponsiveDataTable
        columns={VAULT_POSITION_COLUMNS}
        data={data}
        loading={isLoading}
        linkFormatter={getPositionHref}
        sorting={sorting}
        onSortingChange={setSorting}
        desktop={{
          estimateSize: 72,
          trClassName: 'h-[72px]',
          thClassName: '!h-12 first:!pl-6',
        }}
        mobile={{
          columns: VAULT_POSITION_METRIC_COLUMNS,
          rowRenderer: renderMobilePosition,
        }}
      />
    </VaultsPortfolioCard>
  )
}

function VaultsPortfolioCard({
  actions,
  children,
}: {
  actions?: ReactNode
  children: ReactNode
}): ReactNode {
  return (
    <Card className="!bg-transparent !border-transparent">
      <CardHeader className="!px-0 !py-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="!text-xl lg:!text-2xl">
            Your Portfolio
          </CardTitle>
          {actions}
        </div>
      </CardHeader>
      {children}
    </Card>
  )
}
