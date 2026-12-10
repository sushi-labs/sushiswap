'use client'

import {
  Card,
  CardHeader,
  classNames,
  DataTableSortMenu,
  ResponsiveDataTable,
  Slot,
} from '@sushiswap/ui'
import type { SortingState } from '@tanstack/react-table'
import { type ReactNode, useState } from 'react'
import {
  type ConcentratedPositionTableRow,
  columns,
  mobileColumns,
} from './columns'

const sortOptions = [
  { id: 'positionSize', label: 'Position Size' },
  { id: 'unclaimed', label: 'Unclaimed fees' },
]

export function ConcentratedPositionsTableView({
  rows,
  isLoading,
  actions,
  title,
  fallback,
  testId = 'concentrated-positions',
  scrollMode,
}: {
  rows: ConcentratedPositionTableRow[]
  isLoading: boolean
  actions?: ReactNode
  title?: ReactNode
  fallback?: ReactNode
  testId?: string
  scrollMode?: 'element' | 'window'
}): ReactNode {
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'positionSize', desc: true },
  ])

  return (
    <Card className="!bg-transparent !border-transparent">
      <CardHeader className="!px-0 !py-2">
        <div
          className={classNames(
            'flex flex-wrap items-center gap-4',
            title ? 'justify-between' : 'justify-end',
          )}
        >
          {title}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <DataTableSortMenu
              buttonVariant="ghost"
              label="positions"
              options={sortOptions}
              sorting={sorting}
              onSortingChange={setSorting}
              className="md:hidden"
            />
            {actions}
          </div>
        </div>
      </CardHeader>
      {fallback ?? (
        <ResponsiveDataTable
          data={rows}
          columns={columns}
          loading={isLoading}
          breakpoint="md"
          scrollMode={scrollMode}
          sorting={sorting}
          onSortingChange={setSorting}
          linkFormatter={(row) => row.href}
          desktop={{
            testId,
            estimateSize: 72,
            trClassName: 'h-[72px]',
            rowRenderer: ({ original }, rowNode) =>
              original.onSelect ? (
                <Slot className="cursor-pointer" onClick={original.onSelect}>
                  {rowNode}
                </Slot>
              ) : (
                rowNode
              ),
          }}
          mobile={{
            isExpandedOverride: true,
            hideExpand: true,
            columns: mobileColumns,
            onRowClick: (row) => row.onSelect?.(),
            getRowLabel: ({ token0, token1, tokenId }) => {
              const position = `View ${token0.symbol}/${token1.symbol} position`
              return tokenId ? `${position} #${tokenId}` : position
            },
          }}
        />
      )}
    </Card>
  )
}
