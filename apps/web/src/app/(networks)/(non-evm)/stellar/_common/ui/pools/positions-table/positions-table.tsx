'use client'

import { PlusIcon } from '@heroicons/react/20/solid'
import { Button, DataTable, LinkInternal } from '@sushiswap/ui'
import type { PaginationState } from '@tanstack/react-table'
import { type ReactElement, useMemo, useState } from 'react'
import { usePoolFilters } from 'src/app/(networks)/_ui/pools-filters-provider'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import {
  type PositionSummary,
  useMyPosition,
} from '~stellar/_common/lib/hooks/position/use-my-position'
import { useStellarWallet } from '~stellar/providers'
import {
  APR_COLUMN,
  COLLECT_FEES_COLUMN,
  COLLECTABLE_FEES_COLUMN,
  POSITION_NAME_COLUMN,
  PRICE_RANGE_COLUMN,
  SIZE_COLUMN,
  VALUE_COLUMN,
} from './position-columns'
import {
  PositionsTableCard,
  PositionsTableSkeleton,
  PositionsWalletPrompt,
} from './positions-table-card'

const title = 'My Positions'
const walletMessage = 'Connect your wallet to view positions.'
const columns = [
  POSITION_NAME_COLUMN,
  PRICE_RANGE_COLUMN,
  VALUE_COLUMN,
  SIZE_COLUMN,
  APR_COLUMN,
  COLLECTABLE_FEES_COLUMN,
  COLLECT_FEES_COLUMN,
]

type PositionsTableProps = {
  hideNewPositionButton?: boolean
}

export type IPositionRowData = PositionSummary

export function PositionsTable({
  hideNewPositionButton,
}: PositionsTableProps): ReactElement {
  const account = useAccount('stellar')
  const { isLoading: isWalletLoading } = useStellarWallet()
  const [paginationState, setPaginationState] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const { tokenSymbols } = usePoolFilters()
  const { positions, isLoading: isPositionLoading } = useMyPosition({
    userAddress: account,
    excludeDust: true,
  })

  const isLoading = isWalletLoading || isPositionLoading

  const filteredData = useMemo(() => {
    if (!positions) return []
    if (!tokenSymbols.length) return positions
    const queries = tokenSymbols.map((symbol) =>
      symbol.toLowerCase().replaceAll(' ', ''),
    )

    return positions.filter((position) => {
      const positionValues = [
        position.pool,
        position.token0.address,
        position.token1.address,
        position.token0.symbol,
        position.token1.symbol,
        position.token0.name,
        position.token1.name,
      ]

      return positionValues.some((value) =>
        queries.some((query) => value.toLowerCase().includes(query)),
      )
    })
  }, [positions, tokenSymbols])

  return (
    <PositionsTableCard
      title={title}
      count={filteredData.length}
      isLoading={isLoading}
      actions={
        !hideNewPositionButton && account ? (
          <Button icon={PlusIcon} asChild size="sm">
            <LinkInternal shallow={true} href="/stellar/pool/add">
              Create position
            </LinkInternal>
          </Button>
        ) : null
      }
    >
      {!account ? (
        <PositionsWalletPrompt message={walletMessage} isLoading={isLoading} />
      ) : (
        <DataTable
          loading={isLoading}
          data={filteredData}
          columns={columns}
          linkFormatter={(data: IPositionRowData) => {
            return `/stellar/pool/${data.pool}`
          }}
          externalLink={false}
          pagination={true}
          state={{
            pagination: paginationState,
          }}
          onPaginationChange={setPaginationState}
          thClassName="whitespace-nowrap"
        />
      )}
    </PositionsTableCard>
  )
}

export function MyPositionsTableSkeleton(): ReactElement {
  return (
    <PositionsTableSkeleton
      title={title}
      columns={columns}
      walletMessage={walletMessage}
    />
  )
}
