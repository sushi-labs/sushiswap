import { SkeletonBox, SkeletonCircle, SkeletonText } from '@sushiswap/ui'
import type { ColumnDef } from '@tanstack/react-table'
import { formatPercent, formatUSD } from 'sushi'
import type { StellarPool } from '~stellar/_common/lib/hooks/pool/use-stellar-pools'
import { LiquidityPairCell } from '../pools/liquidity-pair-cell'

export const NAME_COLUMN: ColumnDef<StellarPool, unknown> = {
  id: 'name',
  header: 'Name',
  cell: ({ row: { original: pool } }) => (
    <LiquidityPairCell
      name={pool.name}
      token0={pool.token0}
      token1={pool.token1}
      swapFee={formatPercent(pool.swapFee)}
      isIncentivized={pool.isIncentivized}
    />
  ),
  meta: {
    body: {
      skeleton: (
        <div className="flex h-10 items-center gap-4 md:h-[74px]">
          <div className="flex shrink-0 items-center">
            <SkeletonCircle radius={26} />
            <SkeletonCircle radius={26} className="-ml-2" />
          </div>
          <div className="w-20">
            <SkeletonText fontSize="sm" />
            <SkeletonBox className="h-3 w-10 !rounded-full" />
          </div>
        </div>
      ),
    },
  },
}

export const TVL_COLUMN: ColumnDef<StellarPool, unknown> = {
  id: 'liquidityUSD',
  header: 'TVL',
  accessorFn: (row) => row.liquidityUSD,
  sortingFn: ({ original: rowA }, { original: rowB }) =>
    rowA.liquidityUSD - rowB.liquidityUSD,
  cell: (props) =>
    Number.isNaN(props.row.original.liquidityUSD) ||
    !Number.isFinite(props.row.original.liquidityUSD)
      ? '$0.00'
      : formatUSD(props.row.original.liquidityUSD),
  meta: {
    body: {
      skeleton: <SkeletonText fontSize="xs" className="max-w-14" />,
    },
  },
}

export const VOLUME_1D_COLUMN: ColumnDef<StellarPool, unknown> = {
  id: 'volumeUSD1d',
  header: 'Volume (24h)',
  accessorFn: (row) => row.volumeUSD1d,
  sortingFn: ({ original: rowA }, { original: rowB }) =>
    rowA.volumeUSD1d - rowB.volumeUSD1d,
  cell: (props) =>
    Number.isNaN(props.row.original.volumeUSD1d) ||
    !Number.isFinite(props.row.original.volumeUSD1d)
      ? '$0.00'
      : formatUSD(props.row.original.volumeUSD1d),
  meta: {
    body: {
      skeleton: <SkeletonText fontSize="xs" className="max-w-14" />,
    },
  },
}

export const FEES_1D_COLUMN: ColumnDef<StellarPool, unknown> = {
  id: 'feeUSD1d',
  header: 'Fees (24h)',
  accessorFn: (row) => row.feeUSD1d,
  sortingFn: ({ original: rowA }, { original: rowB }) =>
    rowA.feeUSD1d - rowB.feeUSD1d,
  cell: (props) =>
    Number.isNaN(props.row.original.feeUSD1d) ||
    !Number.isFinite(props.row.original.feeUSD1d)
      ? '$0.00'
      : formatUSD(props.row.original.feeUSD1d),
  meta: {
    body: {
      skeleton: <SkeletonText fontSize="xs" className="max-w-12" />,
    },
  },
}

export const TRANSACTIONS_1D_COLUMN: ColumnDef<StellarPool, unknown> = {
  id: 'txCount1d',
  header: 'Transactions (24h)',
  accessorFn: (row) => row.txCount1d,
  sortingFn: ({ original: rowA }, { original: rowB }) =>
    rowA.txCount1d - rowB.txCount1d,
  cell: (props) => props.row.original.txCount1d,
  meta: {
    body: {
      skeleton: <SkeletonText fontSize="xs" className="max-w-10" />,
    },
  },
}

export const APR_COLUMN: ColumnDef<StellarPool, unknown> = {
  id: 'totalApr1d',
  header: 'APR',
  accessorFn: (row) => row.totalApr1d,
  sortingFn: ({ original: rowA }, { original: rowB }) =>
    rowA.totalApr1d - rowB.totalApr1d,
  cell: (props) => formatPercent(props.row.original.totalApr1d),
  meta: {
    body: {
      skeleton: <SkeletonText fontSize="xs" className="max-w-12" />,
    },
  },
}
