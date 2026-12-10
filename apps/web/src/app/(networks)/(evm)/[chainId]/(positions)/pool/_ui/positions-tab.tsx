'use client'

import { isSushiSwapV4ChainId } from '@sushiswap/graph-client/data-api'
import { Card, Tabs, TabsContent } from '@sushiswap/ui'
import type { FC } from 'react'
import { usePoolFilters } from 'src/app/(networks)/_ui/pools-filters-provider'
import { ConnectButton } from 'src/lib/wagmi/components/connect-button'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import {
  type BladeChainId,
  getEvmChainById,
  isSushiSwapV2ChainId,
  type SushiSwapChainId,
} from 'sushi/evm'
import { V2MigrationNotice } from '~evm/[chainId]/_ui/v2-migration-notice'
import { ConcentratedPositionsTable } from '~evm/[chainId]/pool/_ui/concentrated-positions-table/concentrated-positions-table'
import { V4ConcentratedPositionsTable } from '~evm/[chainId]/pool/_ui/concentrated-positions-table/v4-concentrated-positions-table'
import { AllPositionsTable } from './all-positions-table'
import { usePositionFilters } from './position-filters-provider'
import { V2PositionsTable } from './v2-positions-table'

export const PositionsTab: FC<{
  chainId: SushiSwapChainId | BladeChainId
}> = ({ chainId }) => {
  const {
    state: { tab, hideClosedPositions },
  } = usePositionFilters()
  const { tokenSymbols } = usePoolFilters()
  const address = useAccount('evm')

  if (!address) {
    return (
      <div className="mt-4 mb-8">
        <Card variant="outline" className="!bg-transparent !border-transparent">
          <div className="flex flex-col justify-center gap-2 items-center min-h-[250px]">
            <p className="text-muted-foreground text-sm">
              Connect your wallet to view positions.
            </p>
            <ConnectButton namespace="evm" />
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col mt-3 mb-8 gap-3">
      <Tabs value={tab} defaultValue={tab}>
        <TabsContent value="all">
          <AllPositionsTable chainId={chainId} />
        </TabsContent>
        {isSushiSwapV4ChainId(chainId) && (
          <TabsContent value="v4">
            <V4ConcentratedPositionsTable
              chainId={chainId}
              account={address}
              hideClosedPositions={hideClosedPositions}
              tokenSymbols={tokenSymbols}
            />
          </TabsContent>
        )}
        <TabsContent value="v3">
          <ConcentratedPositionsTable
            chainId={chainId}
            hideNewSmartPositionButton={true}
            hideNewPositionButton={true}
            hideCollectAllButton={true}
            hideClosedPositions={hideClosedPositions}
          />
        </TabsContent>
        {isSushiSwapV2ChainId(chainId) && (
          <TabsContent value="v2">
            <V2PositionsTable
              chainId={chainId}
              rowLink={(row) =>
                `/${getEvmChainById(chainId).key}/pool/v2/${row.pool.address}/add`
              }
            />
          </TabsContent>
        )}
      </Tabs>
      {tab === 'v2' ? <V2MigrationNotice /> : null}
    </div>
  )
}
