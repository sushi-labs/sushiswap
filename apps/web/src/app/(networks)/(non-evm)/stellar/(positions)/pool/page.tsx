import { PositionsPageContent } from '~stellar/_common/ui/pools/positions-table/positions-page-content'
import { PositionsTable } from '~stellar/_common/ui/pools/positions-table/positions-table'

export default function Page() {
  return (
    <PositionsPageContent>
      <PositionsTable hideNewPositionButton />
    </PositionsPageContent>
  )
}
