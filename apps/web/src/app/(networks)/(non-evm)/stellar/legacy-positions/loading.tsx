import type { ReactElement } from 'react'
import { PositionsPageContent } from '~stellar/_common/ui/pools/positions-table/positions-page-content'
import { LegacyPositionsTableSkeleton } from './table/legacy-positions-table'

export default function Loading(): ReactElement {
  return (
    <PositionsPageContent isLoading>
      <LegacyPositionsTableSkeleton />
    </PositionsPageContent>
  )
}
