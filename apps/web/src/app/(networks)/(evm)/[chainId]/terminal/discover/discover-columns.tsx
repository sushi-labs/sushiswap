'use client'
import { BoltIcon } from '@heroicons/react/20/solid'
import {
  Button,
  SkeletonBox,
  SkeletonCircle,
  SkeletonText,
} from '@sushiswap/ui'
import type { CellContext, ColumnDef } from '@tanstack/react-table'
import type { ReactNode } from 'react'
import { evmCurrencyFromToken } from 'src/lib/currency-from-chain-id'
import { formatNumber } from 'sushi'
import { SparklineCell } from '~evm/[chainId]/explore/tokens/_ui/sparkline-cell'
import { formatCount, formatPercentChange, formatUsd } from '../_lib/format'
import { PoolBadges } from '../_ui/pool-badges'
import { PoolIdentity } from '../_ui/pool-identity'
import { Signed } from '../_ui/signed'
import { UsdPrice } from '../_ui/usd-price'
import { useDiscoverRow } from './discover-context'
import type { DiscoverRow } from './discover-row'

/** Desktop table options shared by Discover and its loading skeleton. */
export const DISCOVER_TABLE = {
  estimateSize: 75,
  skeletonRowCount: 25,
  // Fixed layout holds the column sizes below when a new window's numbers arrive.
  tableClassName: 'table-fixed [&_td]:py-0',
}

type Cell = (props: CellContext<DiscoverRow, unknown>) => ReactNode

/** Value-sized placeholder, so loading rows read as data rather than bars. */
function valueSkeleton(width: string) {
  return {
    body: {
      skeleton: (
        <div className={width}>
          <SkeletonText fontSize="sm" />
        </div>
      ),
    },
  }
}
const textSkeleton = valueSkeleton('w-16')

// Every cell is created once, at module level. TanStack renders a cell
// function as a component, so a new function would remount the cell and
// reload its token icons; changing values come from DiscoverRowContext.

function usdColumn(
  id: string,
  header: string,
  value: (row: DiscoverRow) => number | null,
): ColumnDef<DiscoverRow> {
  return {
    id,
    header,
    size: 110,
    cell: ({ row }) => (
      <span className="tabular-nums">{formatUsd(value(row.original))}</span>
    ),
    meta: textSkeleton,
  }
}

const PoolCell: Cell = ({ row }) => {
  const { chainId } = useDiscoverRow()
  const { pool, base, quote } = row.original
  return (
    <PoolIdentity
      base={evmCurrencyFromToken(chainId, base)}
      quote={evmCurrencyFromToken(chainId, quote)}
      meta={<PoolBadges pool={pool} />}
    />
  )
}

const QuickBuyCell: Cell = ({ row }) => {
  const { quickBuy, onQuickBuy } = useDiscoverRow()
  const { pool, base } = row.original
  return (
    <div className="flex w-full justify-end">
      {/* Every row pays with the toolbar's quick-buy token and amount. */}
      <Button
        variant="blank"
        disabled={!quickBuy.amount}
        className="!h-[35px] !min-h-0 w-[120px] !gap-1.5 rounded-full bg-primary !text-[13px] font-normal text-background hover:opacity-90"
        aria-label={`Buy ${base.symbol} with ${quickBuy.amount} ${quickBuy.symbol}`}
        onClick={(event) => {
          event.preventDefault()
          onQuickBuy(pool.key)
        }}
      >
        <BoltIcon aria-hidden="true" className="size-3" />
        Buy {quickBuy.amount}
      </Button>
    </div>
  )
}

const poolColumn: ColumnDef<DiscoverRow> = {
  id: 'pool',
  header: 'Pool',
  size: 260,
  cell: PoolCell,
  meta: {
    body: {
      skeleton: (
        // Loading cells get less padding than linked cells; py-4 keeps row heights stable.
        <div className="flex w-full items-center gap-3 lg:py-4">
          <div className="flex shrink-0">
            <SkeletonCircle radius={28} />
            <div className="-ml-2">
              <SkeletonCircle radius={28} />
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="w-[126px] max-w-full">
              <SkeletonText fontSize="sm" />
            </div>
            <div className="flex gap-2">
              <SkeletonBox className="h-5 w-[73px] shrink-0 !rounded-full" />
              <SkeletonBox className="h-5 w-11 shrink-0 !rounded-full" />
            </div>
          </div>
        </div>
      ),
    },
  },
}

const sparklineSize = { width: 104, height: 35 } as const

const trendColumn: ColumnDef<DiscoverRow> = {
  id: 'trend',
  header: 'Trend',
  size: 120,
  cell: ({ row }) => (
    <SparklineCell
      area
      // Match the % column, which compares against the exact window start.
      positive={
        row.original.priceChangePercent == null
          ? undefined
          : row.original.priceChangePercent >= 0
      }
      data={row.original.sparkline}
      {...sparklineSize}
    />
  ),
  meta: {
    body: {
      skeleton: (
        <svg
          {...sparklineSize}
          viewBox="0 0 104 35"
          aria-hidden="true"
          className="h-auto max-w-full text-black/[0.10] dark:text-white/[0.10] black:text-white/[0.25] motion-safe:animate-pulse"
        >
          <path
            d="M2 18 Q14 8 26 18 T50 18 T74 18 T102 18"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeDasharray="3 4"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      ),
    },
  },
}

const priceColumn: ColumnDef<DiscoverRow> = {
  id: 'price',
  header: 'Price',
  size: 110,
  cell: ({ row }) => (
    <span className="tabular-nums">
      <UsdPrice value={row.original.basePriceUsd} />
    </span>
  ),
  meta: textSkeleton,
}

const changeCell: Cell = ({ row }) => (
  <Signed value={row.original.priceChangePercent}>
    {formatPercentChange(row.original.priceChangePercent)}
  </Signed>
)

const txnsColumn: ColumnDef<DiscoverRow> = {
  id: 'txns',
  header: 'Txns',
  size: 130,
  cell: ({ row }) => {
    const { tradeCount, buys } = row.original
    return (
      <div className="flex flex-col gap-0.5 tabular-nums">
        <span>{formatNumber(tradeCount)}</span>
        <span className="whitespace-nowrap text-xs font-normal">
          <span className="text-green">{formatNumber(buys)}</span>
          <span className="text-muted-foreground"> / </span>
          <span className="text-red">{formatNumber(tradeCount - buys)}</span>
        </span>
      </div>
    )
  },
  meta: {
    body: {
      skeleton: (
        <div className="flex w-16 flex-col gap-1">
          <SkeletonText fontSize="sm" />
          <SkeletonText fontSize="xs" />
        </div>
      ),
    },
  },
}

const holdersColumn: ColumnDef<DiscoverRow> = {
  id: 'holders',
  header: 'Holders',
  size: 90,
  cell: ({ row }) => (
    <span className="tabular-nums">{formatCount(row.original.holders)}</span>
  ),
  meta: valueSkeleton('w-12'),
}

const marketCapColumn = usdColumn(
  'marketCap',
  'Market cap',
  (row) => row.marketCapUsd,
)
const volumeColumn = usdColumn('volume', 'Volume', (row) => row.volumeUsd)
const liquidityColumn = usdColumn('liquidity', 'Liquidity', (row) => row.tvlUsd)

const actionColumn: ColumnDef<DiscoverRow> = {
  id: 'action',
  header: 'Action',
  size: 140,
  cell: QuickBuyCell,
  meta: {
    header: { className: 'text-right' },
    disableLink: true,
    body: {
      skeleton: (
        <SkeletonBox className="ml-auto h-[35px] w-[120px] rounded-full" />
      ),
    },
  },
}

/** Discover's columns; only the change column's header follows the window. */
export function discoverColumns(
  intervalLabel: string,
): ColumnDef<DiscoverRow>[] {
  return [
    poolColumn,
    trendColumn,
    priceColumn,
    {
      id: 'change',
      header: `${intervalLabel} %`,
      size: 90,
      cell: changeCell,
      meta: valueSkeleton('w-12'),
    },
    marketCapColumn,
    volumeColumn,
    txnsColumn,
    holdersColumn,
    liquidityColumn,
    actionColumn,
  ]
}
