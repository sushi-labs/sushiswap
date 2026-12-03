import type { ReactElement } from 'react'
import { PositionsPageContent } from '~stellar/_common/ui/pools/positions-table/positions-page-content'
import { MyPositionsTableSkeleton } from '~stellar/_common/ui/pools/positions-table/positions-table'

export default function Loading(): ReactElement {
  return (
    <PositionsPageContent isLoading>
      <MyPositionsTableSkeleton />
    </PositionsPageContent>
  )
}
