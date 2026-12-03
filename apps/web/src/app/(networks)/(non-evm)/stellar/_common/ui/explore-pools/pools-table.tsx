'use client'

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataTableSortMenu,
  ResponsiveDataTable,
  SkeletonBox,
} from '@sushiswap/ui'
import type { ColumnDef, OnChangeFn, SortingState } from '@tanstack/react-table'
import { type ReactElement, useMemo, useState } from 'react'
import { usePoolFilters } from 'src/app/(networks)/_ui/pools-filters-provider'
import {
  type StellarPool,
  useStellarPools,
} from '~stellar/_common/lib/hooks/pool/use-stellar-pools'
import {
  APR_COLUMN,
  FEES_1D_COLUMN,
  NAME_COLUMN,
  TRANSACTIONS_1D_COLUMN,
  TVL_COLUMN,
  VOLUME_1D_COLUMN,
} from './columns'

const COLUMNS = [
  NAME_COLUMN,
  TVL_COLUMN,
  VOLUME_1D_COLUMN,
  FEES_1D_COLUMN,
  TRANSACTIONS_1D_COLUMN,
  APR_COLUMN,
]

const MOBILE_COLUMNS: ColumnDef<StellarPool, unknown>[] = [
  NAME_COLUMN,
  { id: 'blank-1', header: () => null, cell: () => null },
  { id: 'blank-2', header: () => null, cell: () => null },
  TVL_COLUMN,
  VOLUME_1D_COLUMN,
  FEES_1D_COLUMN,
  TRANSACTIONS_1D_COLUMN,
  APR_COLUMN,
]

const SORT_OPTIONS = [
  { id: 'liquidityUSD', label: 'TVL' },
  { id: 'volumeUSD1d', label: 'Volume (24h)' },
  { id: 'feeUSD1d', label: 'Fees (24h)' },
  { id: 'txCount1d', label: 'Transactions (24h)' },
  { id: 'totalApr1d', label: 'APR' },
]

const DEFAULT_SORTING: SortingState = [{ id: 'liquidityUSD', desc: true }]
const EMPTY_POOLS: StellarPool[] = []

function rowLink(row: StellarPool): string {
  return `/stellar/pool/${row.address}`
}

export function PoolsTable(): ReactElement {
  const [sorting, setSorting] = useState<SortingState>(DEFAULT_SORTING)

  // Get the pool data
  const {
    data: topPools,
    isPending,
    isFetching,
    error,
    refetch,
  } = useStellarPools()

  const { tokenSymbols } = usePoolFilters()

  const filteredMergedPools: StellarPool[] = useMemo(() => {
    const pools = topPools ?? []
    if (tokenSymbols.length === 0) {
      return pools
    }
    return pools.filter((pool) => {
      const poolSearchTermsCaseInsensitive = [
        pool.token0.symbol.toLowerCase(),
        pool.token1.symbol.toLowerCase(),
        pool.address.toLowerCase(),
        pool.token0.address.toLowerCase(),
        pool.token1.address.toLowerCase(),
      ]
      return tokenSymbols.every((symbol) => {
        return poolSearchTermsCaseInsensitive.some((term) =>
          term.startsWith(symbol.toLowerCase()),
        )
      })
    })
  }, [tokenSymbols, topPools])

  // Show error state with retry button
  if (error && !isPending) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Pools</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 gap-4">
            <p className="text-sm text-muted-foreground text-center">
              Failed to load pools. This may be due to a temporary network
              issue.
            </p>
            <p className="text-sm text-red text-center">{error.message}</p>
            <Button onClick={() => refetch()} disabled={isFetching} size="sm">
              {isFetching ? 'Retrying...' : 'Retry'}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <PoolsTableView
      pools={filteredMergedPools}
      loading={isPending}
      sorting={sorting}
      onSortingChange={setSorting}
    />
  )
}

export function PoolsTableSkeleton(): ReactElement {
  return (
    <PoolsTableView loading pools={EMPTY_POOLS} sorting={DEFAULT_SORTING} />
  )
}

function PoolsTableView({
  pools,
  loading,
  sorting,
  onSortingChange,
}: {
  pools: StellarPool[]
  loading: boolean
  sorting: SortingState
  onSortingChange?: OnChangeFn<SortingState>
}): ReactElement {
  return (
    <Card
      aria-busy={loading}
      className="!bg-transparent md:!bg-secondary !border-transparent md:!border-accent"
    >
      <CardHeader className="!px-0 md:!px-6">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex min-h-5 shrink-0 items-center gap-1">
            Pools
            {loading ? (
              <SkeletonBox aria-hidden="true" className="h-3 w-6" />
            ) : (
              <span className="text-muted-foreground text-sm font-normal">
                ({pools.length})
              </span>
            )}
          </CardTitle>
          {onSortingChange ? (
            <DataTableSortMenu
              label="pools"
              options={SORT_OPTIONS}
              sorting={sorting}
              onSortingChange={onSortingChange}
              className="md:hidden"
            />
          ) : (
            <SkeletonBox
              aria-hidden="true"
              className="h-9 w-20 !rounded-full md:hidden"
            />
          )}
        </div>
      </CardHeader>
      <ResponsiveDataTable
        breakpoint="md"
        sorting={sorting}
        onSortingChange={onSortingChange}
        loading={loading}
        linkFormatter={rowLink}
        columns={COLUMNS}
        data={pools}
        desktop={{
          linkScroll: true,
          trClassName: 'h-[72px]',
          estimateSize: 72,
        }}
        mobile={{
          columns: MOBILE_COLUMNS,
          skeleton: <MobilePoolsSkeleton />,
          isExpandedOverride: true,
          hideExpand: true,
          getRowLabel: (pool) => `View ${pool.name} pool`,
        }}
      />
    </Card>
  )
}

function MobilePoolsSkeleton(): ReactElement {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="grid grid-cols-3 gap-x-2 gap-y-4 rounded-2xl border border-accent bg-secondary p-4 text-xs"
        >
          {MOBILE_COLUMNS.map((column) => (
            <div key={column.id} className="min-w-0">
              {typeof column.header === 'string' && (
                <div className="text-muted-foreground">{column.header}</div>
              )}
              {column.meta?.body?.skeleton}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
