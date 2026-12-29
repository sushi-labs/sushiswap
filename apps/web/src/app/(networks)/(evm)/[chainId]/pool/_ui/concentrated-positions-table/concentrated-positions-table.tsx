'use client'

import { PlusIcon } from '@heroicons/react/20/solid'
import { Button, DialogTrigger, LinkInternal } from '@sushiswap/ui'
import { type ReactNode, useMemo } from 'react'
import { usePoolFilters } from 'src/app/(networks)/_ui/pools-filters-provider'
import { useConcentratedLiquidityPositions } from 'src/lib/wagmi/hooks/positions/hooks/use-concentrated-liquidity-positions'
import type { ConcentratedLiquidityPositionWithV3Pool } from 'src/lib/wagmi/hooks/positions/types'
import { Checker } from 'src/lib/wagmi/systems/checker'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import {
  type EvmChainId,
  getEvmChainById,
  isSushiSwapV3ChainId,
  SushiSwapProtocol,
  unwrapEvmToken,
} from 'sushi/evm'
import { ConcentratedLiquidityCollectAllDialog } from '~evm/_ui/concentrated-liquidity-collect-all-dialog'
import type { ConcentratedPositionTableRow } from './columns'
import { ConcentratedPositionsTableView } from './concentrated-positions-table-view'
import { PriceRangeCell } from './price-range-cell'

interface ConcentratedPositionsTableProps {
  chainId: EvmChainId
  poolAddress?: string
  onRowClick?(row: ConcentratedLiquidityPositionWithV3Pool): void
  hideNewSmartPositionButton?: boolean
  hideNewPositionButton?: boolean
  hideClosedPositions?: boolean
  hideCollectAllButton?: boolean
  actions?: ReactNode
}

export function filterV3Positions(
  positions: readonly ConcentratedLiquidityPositionWithV3Pool[],
  {
    tokenSymbols,
    hideClosedPositions,
    poolAddress,
  }: {
    tokenSymbols: readonly string[]
    hideClosedPositions: boolean
    poolAddress?: string
  },
): ConcentratedLiquidityPositionWithV3Pool[] {
  const symbols = new Set(
    tokenSymbols.map((symbol) => symbol.trim().toLowerCase()).filter(Boolean),
  )
  const selectedPoolAddress = poolAddress?.toLowerCase()
  return positions.filter(
    ({ address, liquidity, pool }) =>
      (!hideClosedPositions || liquidity !== 0n) &&
      (!selectedPoolAddress || address.toLowerCase() === selectedPoolAddress) &&
      (!symbols.size ||
        symbols.has(pool.token0.symbol.toLowerCase()) ||
        symbols.has(pool.token1.symbol.toLowerCase())),
  )
}

export function getV3PositionTableRow(
  position: ConcentratedLiquidityPositionWithV3Pool,
  onRowClick?: ConcentratedPositionsTableProps['onRowClick'],
): ConcentratedPositionTableRow {
  const chainKey = getEvmChainById(position.chainId).key
  return {
    chainId: position.chainId,
    protocol: SushiSwapProtocol.SUSHISWAP_V3,
    token0: unwrapEvmToken(position.pool.token0),
    token1: unwrapEvmToken(position.pool.token1),
    tokenId: position.tokenId.toString(),
    fee: position.fee,
    href: `/${chainKey}/pool/v3/${position.address}/${position.tokenId}`,
    range: <PriceRangeCell key={position.tokenId} position={position} />,
    positionUSD: position.position.positionUSD,
    feesUSD: position.position.unclaimedUSD,
    onSelect: onRowClick && (() => onRowClick(position)),
  }
}

export function ConcentratedPositionsTable({
  chainId,
  onRowClick,
  poolAddress,
  hideNewSmartPositionButton = true,
  hideNewPositionButton = false,
  hideClosedPositions = true,
  hideCollectAllButton = false,
  actions,
}: ConcentratedPositionsTableProps): ReactNode {
  const address = useAccount('evm')
  const { tokenSymbols } = usePoolFilters()

  const chainIds = useMemo(() => {
    return isSushiSwapV3ChainId(chainId) ? [chainId] : []
  }, [chainId])

  const { data: positions, isInitialLoading } =
    useConcentratedLiquidityPositions({
      account: address,
      chainIds,
    })

  const filteredPositions = useMemo(
    () =>
      filterV3Positions(positions ?? [], {
        tokenSymbols,
        hideClosedPositions,
        poolAddress,
      }),
    [positions, tokenSymbols, hideClosedPositions, poolAddress],
  )

  const chainKey = getEvmChainById(chainId).key
  const rows = useMemo(
    () =>
      filteredPositions.map((position) =>
        getV3PositionTableRow(position, onRowClick),
      ),
    [filteredPositions, onRowClick],
  )

  return (
    <ConcentratedPositionsTableView
      rows={rows}
      isLoading={isInitialLoading}
      scrollMode="element"
      actions={
        <>
          {!hideCollectAllButton ? (
            <ConcentratedLiquidityCollectAllDialog
              positions={filteredPositions}
              account={address}
              chainId={chainId}
            >
              {({ amounts }) => (
                <div>
                  <Checker.Connect size="sm">
                    <Checker.Network size="sm" chainId={chainId}>
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          disabled={!amounts.length}
                          testId="claim-fees-all"
                        >
                          Claim Fees
                        </Button>
                      </DialogTrigger>
                    </Checker.Network>
                  </Checker.Connect>
                </div>
              )}
            </ConcentratedLiquidityCollectAllDialog>
          ) : null}
          {!hideNewSmartPositionButton ? (
            <LinkInternal
              shallow={true}
              href={`/${chainKey}/pool/v3/${poolAddress}/smart`}
              className="basis-full md:basis-[unset]"
            >
              <Button
                icon={PlusIcon}
                asChild
                size="sm"
                variant="outline"
                className="w-full"
              >
                Create smart position
              </Button>
            </LinkInternal>
          ) : null}
          {!hideNewPositionButton ? (
            <LinkInternal
              shallow={true}
              href={`/${chainKey}/pool/v3/${poolAddress}/create`}
              className="basis-full md:basis-[unset]"
            >
              <Button icon={PlusIcon} asChild size="sm" className="w-full">
                Create position
              </Button>
            </LinkInternal>
          ) : null}
          {actions}
        </>
      }
    />
  )
}
