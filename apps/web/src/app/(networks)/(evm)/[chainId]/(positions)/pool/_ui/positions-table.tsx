import type { V2Position } from '@sushiswap/graph-client/data-api'
import { Card, CardHeader, CardTitle, DataTable, Slot } from '@sushiswap/ui'
import type {
  DisplayColumnDef,
  PaginationState,
  Row,
} from '@tanstack/react-table'
import { type FC, type ReactNode, useCallback, useMemo, useState } from 'react'
import { useSushiV2UserPositions } from 'src/lib/hooks/api/use-sushi-v2-user-positions'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import type { SushiSwapV2ChainId } from 'sushi/evm'
import { APR_COLUMN, NAME_COLUMN_POOL, VALUE_COLUMN } from './columns'

// ! Column types have to be checked manually
const COLUMNS = [
  NAME_COLUMN_POOL,
  VALUE_COLUMN,
  APR_COLUMN,
] as DisplayColumnDef<V2Position, unknown>[]

interface PositionsTableProps {
  chainId: SushiSwapV2ChainId
  onRowClick?(row: V2Position): void
  rowLink?(row: V2Position): string
}

const tableState = { sorting: [{ id: 'value', desc: true }] }

export const PositionsTable: FC<PositionsTableProps> = ({
  chainId,
  onRowClick,
  rowLink,
}) => {
  const address = useAccount('evm')
  const [paginationState, setPaginationState] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const { data: positions, isLoading } = useSushiV2UserPositions({
    user: address,
    chainId,
  })

  const _positions = useMemo(() => {
    if (!positions) return []
    return positions
  }, [positions])

  const rowRenderer = useCallback(
    (row: Row<V2Position>, rowNode: ReactNode) => {
      if (onRowClick)
        return (
          <Slot
            className="cursor-pointer"
            onClick={() => onRowClick?.(row.original)}
          >
            {rowNode}
          </Slot>
        )
      return rowNode
    },
    [onRowClick],
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          My Positions{' '}
          <span className="text-gray-400 dark:text-slate-500">
            ({positions?.length ?? 0})
          </span>
        </CardTitle>
      </CardHeader>
      <DataTable
        loading={isLoading}
        rowRenderer={rowRenderer}
        linkFormatter={rowLink}
        columns={COLUMNS}
        data={_positions}
        pagination={true}
        onPaginationChange={setPaginationState}
        state={{
          ...tableState,
          pagination: paginationState,
        }}
      />
    </Card>
  )
}
