import type { ReactElement } from 'react'
import { TableFiltersNetwork } from 'src/app/(networks)/_ui/table-filters-network'
import { TableFiltersSearchToken } from 'src/app/(networks)/_ui/table-filters-search-token'
import { POOL_SUPPORTED_NETWORKS } from 'src/config'
import { StellarChainId } from 'sushi/stellar'
import { TableFiltersResetButton } from '~evm/[chainId]/_ui/table-filters-reset-button'
import { PoolsTable } from '~stellar/_common/ui/explore-pools/pools-table'
import { ExplorePoolsContent } from './_ui/explore-pools-content'

export default function ExplorePoolsPage(): ReactElement {
  return (
    <ExplorePoolsContent
      filters={
        <>
          <TableFiltersSearchToken />
          <TableFiltersNetwork
            network={StellarChainId.STELLAR}
            supportedNetworks={POOL_SUPPORTED_NETWORKS}
            unsupportedNetworkHref="/ethereum/explore/pools"
          />
          <TableFiltersResetButton />
        </>
      }
    >
      <PoolsTable />
    </ExplorePoolsContent>
  )
}
