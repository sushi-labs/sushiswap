import { DataTableVirtual, MobileTable, useBreakpoint } from '@sushiswap/ui'
import type {
  ColumnDef,
  PaginationState,
  TableState,
} from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import {
  type UserNonFundingLedgerUpdatesItemType,
  useUserNonFundingLedgerUpdates,
} from 'src/lib/perps'
import { useActiveAccountState } from '~evm/perps/active-account-provider'
import { tableRowClassName } from '../_common'
import {
  ACC_VAL_CHANGE_COLUMN,
  ACTION_COLUMN,
  DESTINATION_COLUMN,
  FEE_COLUMN,
  SOURCE_COLUMN,
  STATUS_COLUMN,
  TIME_COLUMN,
} from './columns'

const COLUMNS = [
  TIME_COLUMN,
  STATUS_COLUMN,
  ACTION_COLUMN,
  SOURCE_COLUMN,
  DESTINATION_COLUMN,
  ACC_VAL_CHANGE_COLUMN,
  FEE_COLUMN,
] as ColumnDef<UserNonFundingLedgerUpdatesItemType, unknown>[]

const MOBILE_COLUMNS = [
  TIME_COLUMN,
  STATUS_COLUMN,
  ACTION_COLUMN,
  SOURCE_COLUMN,
  DESTINATION_COLUMN,
  ACC_VAL_CHANGE_COLUMN,
  FEE_COLUMN,
] as ColumnDef<UserNonFundingLedgerUpdatesItemType, unknown>[]

export const DepositsWithdrawalsTable = ({
  isViewAll = false,
}: {
  isViewAll?: boolean
}) => {
  const { isLg } = useBreakpoint('lg')
  const {
    state: { activeAddress, activeAccount },
  } = useActiveAccountState()
  const address = activeAddress
  const { data, isLoading, isError } = useUserNonFundingLedgerUpdates({
    address,
    isVault: activeAccount?.type === 'vault',
    isViewAll,
  })

  const [sorting, setSorting] = useState([{ id: 'timestamp', desc: true }])
  const [paginationState, setPaginationState] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 25,
  })

  const tableData = useMemo(() => {
    if (isError || !data) return []
    //no filterValue for this table
    return data
  }, [data, isError])

  const state: Partial<TableState> = useMemo(() => {
    if (isViewAll) {
      return {
        sorting,
        pagination: paginationState,
      }
    }
    return {
      sorting,
      pagination: {
        pageIndex: 0,
        pageSize: tableData.length,
      },
    }
  }, [tableData, sorting, isViewAll, paginationState])

  return isLg || isViewAll ? (
    <DataTableVirtual
      variant="perps"
      state={state}
      loading={isLoading}
      columns={COLUMNS}
      data={tableData}
      onSortingChange={setSorting}
      thClassName="!h-8 !px-0"
      hideScrollbar={true}
      trClassName={tableRowClassName}
      pagination={isViewAll}
      onPaginationChange={isViewAll ? setPaginationState : undefined}
      skeletonRowCount={isViewAll ? 25 : 10}
    />
  ) : (
    <MobileTable
      variant="perps"
      columns={MOBILE_COLUMNS}
      data={tableData}
      isLoading={isLoading}
      sorting={sorting}
    />
  )
}
