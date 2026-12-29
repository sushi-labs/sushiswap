'use client'

import {
  Card,
  CardHeader,
  CardTitle,
  Container,
  DataTable,
} from '@sushiswap/ui'
import type { ColumnDef, PaginationState } from '@tanstack/react-table'
import { type FC, useMemo, useState } from 'react'
import type { ClaimableRewards } from 'src/lib/hooks/react-query'
import { useClaimableRewards } from 'src/lib/hooks/react-query/rewards/use-claimable-rewards'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import {
  REWARDS_ACTION_COLUMN,
  REWARDS_AMOUNT_COLUMN,
  REWARDS_CHAIN_COLUMN,
} from './columns'

const COLUMNS = [
  REWARDS_CHAIN_COLUMN,
  REWARDS_AMOUNT_COLUMN,
  REWARDS_ACTION_COLUMN,
] satisfies ColumnDef<ClaimableRewards, unknown>[]

export const ClaimableRewardsTab: FC = () => {
  const address = useAccount('evm')
  const { isConnecting } = useConnection()
  const { data: _data, isLoading } = useClaimableRewards({ account: address })

  const [paginationState, setPaginationState] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const data = useMemo(() => (_data ? Object.values(_data) : []), [_data])

  return (
    <Container maxWidth="7xl" className="px-4 mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>
            Claimable Rewards{' '}
            <span className="text-gray-400 dark:text-slate-500">
              ({data.length})
            </span>
          </CardTitle>
        </CardHeader>
        <DataTable
          loading={isLoading || isConnecting}
          columns={COLUMNS}
          data={data}
          pagination={true}
          onPaginationChange={setPaginationState}
          state={{
            pagination: paginationState,
          }}
        />
      </Card>
    </Container>
  )
}
