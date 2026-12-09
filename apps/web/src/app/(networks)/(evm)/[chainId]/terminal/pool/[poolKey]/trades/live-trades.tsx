'use client'
import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid'
import { Button, classNames, ResponsiveDataTable } from '@sushiswap/ui'
import type { CellContext, ColumnDef } from '@tanstack/react-table'
import { createContext, type ReactNode, useContext, useMemo } from 'react'
import { useNow } from 'src/lib/hooks/use-now'
import { type EvmChainId, getEvmChainById } from 'sushi/evm'
import { formatAge, formatRawAmount, formatUsd } from '../../../_lib/format'
import { AddressLink } from '../../../_ui/address-link'
import { endAligned, textCellSkeleton } from '../../../_ui/column-meta'
import { MobileRowsSkeleton } from '../../../_ui/mobile-rows-skeleton'
import { denseTable } from '../../../_ui/terminal-styles'
import { UsdPrice } from '../../../_ui/usd-price'
import { usePoolDetails, usePoolTrades } from '../pool-data-provider'
import styles from './live-trades.module.css'
import { identity, type OrientedTrade } from './trade-batch'

type TradeRow = OrientedTrade

function sideClass(buy: boolean) {
  return buy ? 'text-green' : 'text-red'
}

interface TradeRowContextValue {
  chainId: EvmChainId
  decimals: number
  now: number
  maxValueUsd: number
}

/**
 * Values the trade cells read. Keeping them out of the column definitions
 * keeps every cell function stable, so the clock ticking each second and
 * new trades re-render rows instead of remounting them.
 */
const TradeRowContext = createContext<TradeRowContextValue | null>(null)

function useTradeRow(): TradeRowContextValue {
  const context = useContext(TradeRowContext)
  if (!context) throw new Error('Trade cells need a TradeRowContext')
  return context
}

type Cell = (props: CellContext<TradeRow, unknown>) => ReactNode

const TimeCell: Cell = ({ row }) => {
  const { now } = useTradeRow()
  const { receivedAt } = row.original
  const isNew = receivedAt !== undefined && now - receivedAt < 2500
  const side = row.original.isBuy ? 'buy' : 'sell'
  return (
    <span
      className="whitespace-nowrap text-muted-foreground"
      data-new-trade={isNew ? side : undefined}
      title={new Date(row.original.timestamp * 1000).toLocaleString()}
    >
      {formatAge(row.original.timestamp, now)}
    </span>
  )
}

const SideCell: Cell = ({ row }) => {
  const buy = row.original.isBuy
  return <span className={sideClass(buy)}>{buy ? 'Buy' : 'Sell'}</span>
}

const PriceCell: Cell = ({ row }) => {
  return (
    <span className="tabular-nums">
      <UsdPrice value={row.original.basePriceUsd} />
    </span>
  )
}

const AmountCell: Cell = ({ row }) => {
  const { decimals } = useTradeRow()
  return (
    <span className="tabular-nums">
      {formatRawAmount(row.original.baseAmount, decimals)}
    </span>
  )
}

const ValueCell: Cell = ({ row }) => {
  const { maxValueUsd } = useTradeRow()
  const buy = row.original.isBuy
  const share = maxValueUsd
    ? Math.min(1, (row.original.amountUsd ?? 0) / maxValueUsd)
    : 0
  return (
    <div className="relative flex w-full justify-end">
      <span
        aria-hidden="true"
        className={classNames(
          'absolute -inset-y-2 -right-4 bg-gradient-to-l to-transparent',
          buy ? 'from-green/40' : 'from-red/40',
        )}
        style={{ width: `calc(${share * 100}% + 1rem)` }}
      />
      <span className={`relative tabular-nums ${sideClass(buy)}`}>
        {formatUsd(row.original.amountUsd)}
      </span>
    </div>
  )
}

const TraderCell: Cell = ({ row }) => {
  const { chainId } = useTradeRow()
  return (
    <div className="flex items-center justify-end gap-2">
      {row.original.transactionSender ? (
        <AddressLink
          chainId={chainId}
          address={row.original.transactionSender}
        />
      ) : (
        <span className="text-muted-foreground">—</span>
      )}
      <a
        href={getEvmChainById(chainId).getTransactionUrl(
          row.original.transactionHash,
        )}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="View transaction in block explorer"
        className="text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowTopRightOnSquareIcon className="size-3.5" />
      </a>
    </div>
  )
}

/** Trade columns; only the amount header depends on the base token. */
function tradeColumns(symbol: string): ColumnDef<TradeRow>[] {
  return [
    {
      id: 'time',
      header: 'Time',
      size: 100,
      cell: TimeCell,
      meta: textCellSkeleton(48),
    },
    {
      id: 'side',
      header: 'Side',
      size: 70,
      cell: SideCell,
      meta: textCellSkeleton(30),
    },
    { id: 'price', header: 'Price', cell: PriceCell, meta: endAligned() },
    {
      id: 'amount',
      header: symbol ? `Amount (${symbol})` : 'Amount',
      cell: AmountCell,
      meta: endAligned(),
    },
    {
      id: 'value',
      header: 'Value (USD)',
      cell: ValueCell,
      meta: endAligned(),
    },
    {
      id: 'trader',
      header: 'Trader',
      size: 150,
      cell: TraderCell,
      meta: endAligned(),
    },
  ]
}

const tradeTable = {
  estimateSize: 36,
  scrollClassName: 'max-h-[520px]',
  thClassName: '!h-9',
  skeletonRowCount: 14,
}

export function TradesSkeleton() {
  const columns = tradeColumns('')
  return (
    <div className={denseTable}>
      <ResponsiveDataTable
        breakpoint="md"
        loading
        columns={columns}
        data={[]}
        desktop={{
          ...tradeTable,
          scrollClassName: 'h-[520px] overflow-hidden',
        }}
        mobile={{
          skeleton: (
            <div className="h-[520px] overflow-hidden [&_.h-5]:h-4">
              <MobileRowsSkeleton columns={columns} count={7} />
            </div>
          ),
        }}
      />
    </div>
  )
}

export function LiveTrades() {
  const { chainId, base } = usePoolDetails()
  const { snapshot, rows, pending, error, more } = usePoolTrades()
  // Until mounted, ages count from the newest trade, which both renders share.
  const now = useNow((snapshot.nodes[0]?.timestamp ?? 0) * 1000)
  // Value bars scale against the largest trade on screen.
  const maxValueUsd = Math.max(
    0,
    ...snapshot.nodes.map((row) => row.amountUsd ?? 0),
  )
  const columns = useMemo(() => tradeColumns(base.symbol), [base.symbol])
  const rowContext = useMemo<TradeRowContextValue>(
    () => ({
      chainId,
      decimals: base.decimals,
      now,
      maxValueUsd,
    }),
    [chainId, base.decimals, now, maxValueUsd],
  )
  return (
    <div className={`flex flex-col ${denseTable} ${styles.tape}`}>
      <TradeRowContext.Provider value={rowContext}>
        <ResponsiveDataTable
          breakpoint="md"
          scrollMode="element"
          manualSorting
          loading={false}
          columns={columns}
          data={rows}
          desktop={{ ...tradeTable, getRowId: identity }}
          mobile={{
            scrollClassName: 'max-h-[520px]',
            getRowId: identity,
            rowRenderer: (_row, content) => (
              <div className={styles.mobileRow}>{content}</div>
            ),
          }}
        />
      </TradeRowContext.Provider>
      {error && (
        <p role="alert" className="px-4 pt-3 text-sm text-red">
          Unable to load older trades.
        </p>
      )}
      {snapshot.hasMore && (
        <div className="flex justify-center border-t border-accent px-4 py-3">
          <Button
            size="xs"
            variant="secondary"
            loading={pending}
            onClick={more}
          >
            Load older trades
          </Button>
        </div>
      )}
    </div>
  )
}
