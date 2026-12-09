'use client'
import { ResponsiveDataTable } from '@sushiswap/ui'
import { MobileRowsSkeleton } from '../_ui/mobile-rows-skeleton'
import { TableCard } from '../_ui/table-card'
import { DISCOVER_TABLE, discoverColumns } from './discover-columns'
import type { DiscoverRow } from './discover-row'
import { DEFAULT_INTERVAL, DiscoverToolbar } from './discover-toolbar'

// Loading rows render only each column's skeleton, so no row context is needed.
const columns = discoverColumns(DEFAULT_INTERVAL.label)
const rows: DiscoverRow[] = []

export function DiscoverRowsSkeleton({
  count = DISCOVER_TABLE.skeletonRowCount,
  showColumnHeaders = true,
}: {
  count?: number
  showColumnHeaders?: boolean
}) {
  return (
    <ResponsiveDataTable
      breakpoint="lg"
      manualSorting
      loading
      columns={columns}
      data={rows}
      desktop={{
        ...DISCOVER_TABLE,
        skeletonRowCount: count,
        showColumnHeaders,
      }}
      mobile={{
        skeleton: <MobileRowsSkeleton columns={columns} count={count} />,
      }}
    />
  )
}

export function DiscoverSkeleton() {
  return (
    <section
      aria-label="Loading pools"
      aria-busy="true"
      className="flex flex-col"
    >
      <DiscoverToolbar interval={DEFAULT_INTERVAL} disabled />
      <TableCard>
        <DiscoverRowsSkeleton />
      </TableCard>
    </section>
  )
}
