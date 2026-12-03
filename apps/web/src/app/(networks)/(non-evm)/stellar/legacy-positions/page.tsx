import { PositionsPageContent } from '~stellar/_common/ui/pools/positions-table/positions-page-content'
import { LegacyPositionsTable } from './table/legacy-positions-table'

export default function Page() {
  return (
    <PositionsPageContent>
      <LegacyPositionsTable />
    </PositionsPageContent>
  )
}
