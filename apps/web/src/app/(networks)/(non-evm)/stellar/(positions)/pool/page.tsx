import { TableFiltersNetwork } from 'src/app/(networks)/_ui/table-filters-network'
import { POOL_SUPPORTED_NETWORKS } from 'src/config'
import { StellarChainId } from 'sushi/stellar'
import { PositionsPageContent } from '~stellar/_common/ui/pools/positions-table/positions-page-content'
import { PositionsTable } from '~stellar/_common/ui/pools/positions-table/positions-table'

export default function Page() {
  return (
    <PositionsPageContent
      networkSelector={
        <TableFiltersNetwork
          network={StellarChainId.STELLAR}
          supportedNetworks={POOL_SUPPORTED_NETWORKS}
          unsupportedNetworkHref="/ethereum/pool"
        />
      }
    >
      <PositionsTable hideNewPositionButton />
    </PositionsPageContent>
  )
}
