import type { ReactElement } from 'react'
import { TableFiltersSearchToken } from 'src/app/(networks)/_ui/table-filters-search-token'
import { TableFiltersResetButton } from '~evm/[chainId]/_ui/table-filters-reset-button'
import { PoolsTable } from '~stellar/_common/ui/explore-pools/pools-table'
import { ExplorePoolsContent } from './_ui/explore-pools-content'

export default function ExplorePoolsPage(): ReactElement {
  return (
    <ExplorePoolsContent
      filters={
        <>
          <TableFiltersSearchToken />
          <TableFiltersResetButton />
        </>
      }
    >
      <PoolsTable />
    </ExplorePoolsContent>
  )
}
