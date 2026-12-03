'use client'

import { DataTable } from '@sushiswap/ui'
import type { PaginationState } from '@tanstack/react-table'
import { type ReactElement, useMemo, useState } from 'react'
import { usePoolFilters } from 'src/app/(networks)/_ui/pools-filters-provider'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { useMyUnmigratedLegacyPositions } from '~stellar/_common/lib/hooks/position/use-my-legacy-position'
import {
  PositionsTableCard,
  PositionsTableSkeleton,
  PositionsWalletPrompt,
} from '~stellar/_common/ui/pools/positions-table/positions-table-card'
import { useStellarWallet } from '~stellar/providers'
import {
  COLLECTABLE_COLUMN,
  MIGRATE_COLUMN,
  POSITION_NAME_COLUMN,
  PRICE_RANGE_COLUMN,
  PRINCIPAL_COLUMN,
} from './legacy-position-columns'

const title = 'My Legacy Positions'
const walletMessage = 'Connect your wallet to migrate your positions.'
const columns = [
  POSITION_NAME_COLUMN,
  PRICE_RANGE_COLUMN,
  PRINCIPAL_COLUMN,
  COLLECTABLE_COLUMN,
  MIGRATE_COLUMN,
]

export function LegacyPositionsTable(): ReactElement {
  const account = useAccount('stellar')
  const { isLoading: isWalletLoading } = useStellarWallet()
  const [paginationState, setPaginationState] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const { tokenSymbols } = usePoolFilters()
  const { positions, isLoading: isPositionLoading } =
    useMyUnmigratedLegacyPositions({
      userAddress: account,
    })

  const isLoading = isWalletLoading || isPositionLoading

  const filteredData = useMemo(() => {
    if (!positions) {
      return []
    }
    if (!tokenSymbols.length) {
      return positions
    }
    const queries = tokenSymbols.map((symbol) =>
      symbol.toLowerCase().replaceAll(' ', ''),
    )

    const searchResults = positions.filter((position) => {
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

    return searchResults
  }, [positions, tokenSymbols])

  return (
    <PositionsTableCard
      title={title}
      count={filteredData.length}
      isLoading={isLoading}
    >
      {!account ? (
        <PositionsWalletPrompt message={walletMessage} isLoading={isLoading} />
      ) : (
        <DataTable
          loading={isLoading}
          data={filteredData}
          columns={columns}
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

export function LegacyPositionsTableSkeleton(): ReactElement {
  return (
    <PositionsTableSkeleton
      title={title}
      columns={columns}
      walletMessage={walletMessage}
    />
  )
}
