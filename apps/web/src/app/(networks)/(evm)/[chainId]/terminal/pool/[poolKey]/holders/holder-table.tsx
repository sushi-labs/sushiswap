'use client'
import {
  getTerminalHolders,
  type TerminalChainId,
  type TerminalHolders,
} from '@sushiswap/graph-client/data-api'
import { Button, ResponsiveDataTable } from '@sushiswap/ui'
import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import type { EvmAddress } from 'sushi/evm'
import { formatUnits } from 'viem'
import { formatAmount, formatShare, formatUsd } from '../../../_lib/format'
import { AddressLink } from '../../../_ui/address-link'
import { endAligned, textCellSkeleton } from '../../../_ui/column-meta'
import { MobileRowsSkeleton } from '../../../_ui/mobile-rows-skeleton'
import { denseTable } from '../../../_ui/terminal-styles'
import {
  usePoolDetails,
  usePoolHolders,
  usePoolPrices,
} from '../pool-data-provider'
import { HOLDERS_PAGE_SIZE } from './use-holders'

type Snapshot = NonNullable<TerminalHolders>
type Page = Snapshot['holders']
type HolderRow = Page['nodes'][number] & {
  rank: number
  amount: number
  share: number | null
}

interface Pagination {
  cursor: Snapshot['streamCursor'] | undefined
  pages: Page[]
  status: 'idle' | 'pending' | 'error'
}

function holderId(row: HolderRow): string {
  return row.holder.toLowerCase()
}

interface HolderTableProps {
  chainId: TerminalChainId
  token: EvmAddress
  decimals: number
}

export function HolderTable() {
  const { chainId, base } = usePoolDetails()
  const { data } = usePoolHolders()

  if (data === null)
    return (
      <p className="p-4 text-sm text-muted-foreground">
        Holder data is not available for this token.
      </p>
    )

  return (
    <HolderPages
      key={`${chainId}:${base.address}`}
      chainId={chainId}
      token={base.address}
      decimals={base.decimals}
      snapshot={data}
    />
  )
}

function HolderPages({
  snapshot,
  chainId,
  token,
  decimals,
}: HolderTableProps & { snapshot: Snapshot | undefined }) {
  const { basePriceUsd } = usePoolPrices()
  const cursor = snapshot?.streamCursor

  const [pagination, setPagination] = useState<Pagination>({
    cursor,
    pages: [],
    status: 'idle',
  })

  // Reset snapshot-specific paging without replacing the table's scroll container.
  if (pagination.cursor !== cursor) {
    setPagination({ cursor, pages: [], status: 'idle' })
  }

  const { pages, status } = pagination
  const page = pages.at(-1) ?? snapshot?.holders
  const offset = pages.length * HOLDERS_PAGE_SIZE

  async function more(): Promise<void> {
    if (!page?.endCursor || status === 'pending') return
    const request: Pagination = { ...pagination, status: 'pending' }
    setPagination(request)
    try {
      const result = await getTerminalHolders({
        input: {
          chainId,
          token,
          first: HOLDERS_PAGE_SIZE,
          after: page.endCursor,
        },
      })
      if (!result) throw new Error('Holder page unavailable')
      setPagination((current) =>
        current === request
          ? {
              ...current,
              pages: [...current.pages, result.holders],
              status: 'idle',
            }
          : current,
      )
    } catch {
      setPagination((current) =>
        current === request ? { ...current, status: 'error' } : current,
      )
    }
  }

  function previous(): void {
    setPagination((current) => ({
      ...current,
      pages: current.pages.slice(0, -1),
      status: 'idle',
    }))
  }

  const supply = snapshot ? BigInt(snapshot.supply) : 0n
  const columns = useMemo<ColumnDef<HolderRow>[]>(
    () => [
      {
        id: 'rank',
        header: '#',
        size: 48,
        meta: textCellSkeleton(16),
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {row.original.rank}
          </span>
        ),
      },
      {
        id: 'holder',
        header: 'Holder',
        meta: textCellSkeleton(80),
        cell: ({ row }) => (
          <AddressLink chainId={chainId} address={row.original.holder} />
        ),
      },
      {
        id: 'balance',
        header: 'Balance',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatAmount(row.original.amount)}
          </span>
        ),
        meta: endAligned(),
      },
      {
        id: 'valueUsd',
        header: 'Value (USD)',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatUsd(
              basePriceUsd === null ? null : row.original.amount * basePriceUsd,
            )}
          </span>
        ),
        meta: endAligned(),
      },
      {
        id: 'share',
        header: 'Supply share',
        size: 100,
        cell: ({ row }) => (
          <span className="tabular-nums">
            {row.original.share === null
              ? '—'
              : formatShare(row.original.share)}
          </span>
        ),
        meta: endAligned(),
      },
    ],
    [chainId, basePriceUsd],
  )

  const rows = useMemo(
    () =>
      (page?.nodes ?? []).map((node, index) => ({
        ...node,
        amount: Number(formatUnits(BigInt(node.balance), decimals)),
        rank: offset + index + 1,
        share: supply
          ? Number((1_000_000n * BigInt(node.balance)) / supply) / 1_000_000
          : null,
      })),
    [page, offset, supply, decimals],
  )

  return (
    <div className={`flex flex-col ${denseTable}`}>
      <ResponsiveDataTable
        breakpoint="md"
        scrollMode="element"
        manualSorting
        loading={!snapshot}
        columns={columns}
        data={rows}
        desktop={{
          getRowId: holderId,
          estimateSize: 36,
          skeletonRowCount: 14,
          scrollClassName: snapshot
            ? 'max-h-[520px]'
            : 'h-[520px] overflow-hidden',
          thClassName: '!h-9',
        }}
        mobile={{
          getRowId: holderId,
          scrollClassName: 'max-h-[520px]',
          skeleton: (
            <div className="h-[520px] overflow-hidden [&_.h-5]:h-[17px]">
              <MobileRowsSkeleton columns={columns} count={7} />
            </div>
          ),
        }}
      />
      {status === 'error' && (
        <p role="alert" className="px-4 pt-3 text-sm text-red">
          Unable to load more holders.
        </p>
      )}
      {(!snapshot || pages.length > 0 || page?.hasMore) && (
        <div className="flex justify-end gap-2 border-t border-accent px-4 py-3">
          <Button
            size="xs"
            variant="secondary"
            disabled={pages.length === 0}
            onClick={previous}
          >
            Previous
          </Button>
          <Button
            size="xs"
            variant="secondary"
            disabled={!page?.hasMore}
            loading={status === 'pending'}
            onClick={more}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
