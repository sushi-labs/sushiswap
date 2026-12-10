import { SkeletonCircle, SkeletonText } from '@sushiswap/ui'
import type { ColumnDef } from '@tanstack/react-table'
import type { ReactNode } from 'react'
import { formatUSD } from 'sushi'
import { SushiSwapProtocol } from 'sushi/evm'
import { PoolNameCell, type PoolNameCellProps } from './pool-name-cell'

export interface ConcentratedPositionTableRow
  extends Omit<PoolNameCellProps, 'positionId'> {
  tokenId?: string
  href: string
  range: ReactNode
  positionUSD: number | undefined
  feesUSD: number | undefined
  isFeesLoading?: boolean
  onSelect?(): void
}

const skeleton = { body: { skeleton: <SkeletonText fontSize="lg" /> } }

const nameColumn: ColumnDef<ConcentratedPositionTableRow> = {
  id: 'name',
  header: 'Name',
  cell: ({ row }) => (
    <PoolNameCell
      {...row.original}
      positionId={
        row.original.protocol === SushiSwapProtocol.SUSHISWAP_V4
          ? row.original.tokenId
          : undefined
      }
    />
  ),
  meta: {
    body: {
      skeleton: (
        <div className="flex items-center w-full gap-2">
          <div className="flex items-center">
            <SkeletonCircle radius={26} />
            <SkeletonCircle radius={26} className="-ml-[12px]" />
          </div>
          <div className="flex flex-col w-full">
            <SkeletonText fontSize="lg" />
          </div>
        </div>
      ),
      className: '!h-[72px]',
    },
  },
}

const priceRangeColumn: ColumnDef<ConcentratedPositionTableRow> = {
  id: 'priceRange',
  header: 'Price range',
  cell: ({ row }) => row.original.range,
  meta: { ...skeleton, disableLink: true },
}

const positionValueColumn: ColumnDef<ConcentratedPositionTableRow> = {
  id: 'positionSize',
  accessorFn: (row) => row.positionUSD,
  header: 'Position value',
  cell: ({ row }) =>
    row.original.positionUSD === undefined
      ? '—'
      : formatUSD(row.original.positionUSD),
  meta: skeleton,
}

const unclaimedFeesColumn: ColumnDef<ConcentratedPositionTableRow> = {
  id: 'unclaimed',
  accessorFn: (row) => row.feesUSD,
  header: 'Unclaimed fees',
  cell: ({ row }) => {
    const { feesUSD, isFeesLoading } = row.original
    if (feesUSD !== undefined) return formatUSD(feesUSD)
    return isFeesLoading ? <SkeletonText fontSize="lg" /> : '—'
  },
  meta: skeleton,
}

export const columns = [
  nameColumn,
  priceRangeColumn,
  positionValueColumn,
  unclaimedFeesColumn,
]

export const mobileColumns = [
  nameColumn,
  { id: 'blank-1', cell: () => null },
  { id: 'blank-2', cell: () => null },
  positionValueColumn,
  unclaimedFeesColumn,
  { id: 'blank-3', cell: () => null },
  priceRangeColumn,
]
