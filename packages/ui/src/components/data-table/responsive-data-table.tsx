'use client'

import type {
  ColumnDef,
  OnChangeFn,
  SortingState,
  TableMeta,
  TableOptions,
  TableState,
} from '@tanstack/react-table'
import classNames from 'classnames'
import type { ReactElement, ReactNode } from 'react'
import { MobileCardSkeleton } from '../mobile-table/mobile-card-skeleton'
import {
  MobileTable,
  type MobileTableProps,
} from '../mobile-table/mobile-table'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../table'
import {
  type DataTableVirtualProps,
  DataTableVirtualView,
  useVirtualDataTable,
} from './data-table-virtual'

const breakpointClasses = {
  md: { desktop: 'hidden md:block', mobile: 'md:hidden' },
  lg: { desktop: 'hidden lg:block', mobile: 'lg:hidden' },
}

export interface ResponsiveDataTableProps<TData> {
  data: TData[]
  /** Desktop columns define sorting for both layouts, including fields omitted from cards. */
  columns: TableOptions<TData>['columns']
  loading: boolean
  /** Shared row destination. Each layout can override it for custom navigation. */
  linkFormatter?: (value: TData) => string
  meta?: TableMeta<TData>
  /** Minimum width for the desktop table. */
  breakpoint?: keyof typeof breakpointClasses
  scrollMode?: 'element' | 'window'
  sorting?: SortingState
  onSortingChange?: OnChangeFn<SortingState>
  /** Set when the supplied data is already sorted, e.g. by an API. */
  manualSorting?: boolean
  desktop?: Omit<
    DataTableVirtualProps<TData, unknown>,
    | 'columns'
    | 'data'
    | 'loading'
    | 'meta'
    | 'manualSorting'
    | 'onSortingChange'
    | 'state'
  > & {
    state?: Partial<Pick<TableState, 'columnVisibility' | 'pagination'>>
  }
  mobile?: Partial<
    Omit<
      MobileTableProps<TData>,
      'data' | 'isLoading' | 'meta' | 'sorting' | 'orderedRows'
    >
  >
}

/** Shares the rows and sorting between a virtual desktop table and mobile cards. */
export function ResponsiveDataTable<TData>(
  props: ResponsiveDataTableProps<TData>,
): ReactElement {
  const { loading, columns, breakpoint = 'lg', desktop, mobile } = props
  if (loading)
    return (
      <ResponsiveDataTableSkeleton
        columns={columns}
        desktopClassName={breakpointClasses[breakpoint].desktop}
        mobileClassName={breakpointClasses[breakpoint].mobile}
        skeletonRowCount={desktop?.skeletonRowCount}
        scrollClassName={desktop?.scrollClassName}
        thClassName={desktop?.thClassName}
        tableClassName={desktop?.tableClassName}
        showColumnHeaders={desktop?.showColumnHeaders}
        mobileSkeleton={mobile?.skeleton}
      />
    )
  return <LoadedResponsiveDataTable {...props} />
}

function LoadedResponsiveDataTable<TData>({
  data,
  columns,
  loading,
  linkFormatter,
  meta,
  breakpoint = 'lg',
  scrollMode = 'window',
  sorting,
  onSortingChange,
  manualSorting,
  desktop,
  mobile,
}: ResponsiveDataTableProps<TData>): ReactElement {
  const desktopProps = {
    columns,
    linkFormatter,
    scrollMode,
    ...desktop,
    data,
    loading,
    meta,
    manualSorting,
    onSortingChange,
    state: {
      ...desktop?.state,
      sorting,
      pagination:
        desktop?.state?.pagination ??
        (desktop?.pagination
          ? undefined
          : { pageIndex: 0, pageSize: Math.max(data.length, 1) }),
    },
  }
  const table = useVirtualDataTable(desktopProps)

  return (
    <>
      <div className={breakpointClasses[breakpoint].desktop}>
        <DataTableVirtualView {...desktopProps} table={table} />
      </div>
      <div className={breakpointClasses[breakpoint].mobile}>
        <MobileTable
          columns={columns}
          linkFormatter={linkFormatter}
          scrollMode={scrollMode}
          {...mobile}
          data={data}
          isLoading={loading}
          meta={meta}
          sorting={table.getState().sorting}
          orderedRows={table.getPrePaginationRowModel().rows}
        />
      </div>
    </>
  )
}

// TanStack's default column width.
const DEFAULT_COLUMN_SIZE = 150

function columnHeader<TData>(column: ColumnDef<TData, unknown>): ReactNode {
  // A header function needs a live table context; skeletons show text headers only.
  if (typeof column.header !== 'string') return null
  return (
    <div className={column.meta?.header?.className}>
      <span>{column.header}</span>
    </div>
  )
}

/**
 * The loading state of {@link ResponsiveDataTable}, drawn straight from the
 * column definitions. It creates no table instance: TanStack reads the clock
 * as it renders in development, which fails when a skeleton is prerendered.
 */
function ResponsiveDataTableSkeleton<TData>({
  columns,
  desktopClassName,
  mobileClassName,
  skeletonRowCount = 3,
  scrollClassName,
  thClassName,
  tableClassName,
  mobileSkeleton,
  showColumnHeaders = true,
}: {
  columns: ColumnDef<TData, unknown>[]
  desktopClassName: string
  mobileClassName: string
  skeletonRowCount?: number
  scrollClassName?: string
  thClassName?: string
  tableClassName?: string
  showColumnHeaders?: boolean
  mobileSkeleton?: ReactNode
}): ReactElement {
  const rows = Array.from({ length: skeletonRowCount }, (_, i) => i)
  return (
    <>
      <div className={desktopClassName}>
        <div
          className={classNames(
            'space-y-4 border-t border-secondary black:border-white/[0.1]',
            scrollClassName,
          )}
        >
          <Table className={tableClassName}>
            {showColumnHeaders && (
              <TableHeader>
                <TableRow>
                  {columns.map((column, index) => (
                    <TableHead
                      key={column.id ?? index}
                      style={{ width: column.size ?? DEFAULT_COLUMN_SIZE }}
                      className={classNames('px-4', thClassName)}
                    >
                      {columnHeader(column)}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
            )}
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row} testdata-id="table-rows-loading">
                  {columns.map((column, index) => (
                    <TableCell
                      key={column.id ?? index}
                      style={{ width: column.size ?? DEFAULT_COLUMN_SIZE }}
                      className={column.meta?.body?.className}
                    >
                      {column.meta?.body?.skeleton}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
      <div className={mobileClassName}>
        {mobileSkeleton ?? (
          <div className="flex flex-col gap-3">
            <MobileCardSkeleton />
            <MobileCardSkeleton />
            <MobileCardSkeleton />
          </div>
        )}
      </div>
    </>
  )
}
