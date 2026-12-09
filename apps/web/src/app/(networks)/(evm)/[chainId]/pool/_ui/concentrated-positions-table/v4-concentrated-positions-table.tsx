'use client'

import type { SushiSwapV4ChainId } from '@sushiswap/graph-client/data-api'
import { Button, Message, SkeletonText } from '@sushiswap/ui'
import { type ReactNode, useMemo, useState } from 'react'
import {
  useV4PositionPool,
  useV4PositionRows,
  type V4PositionTableRow,
} from 'src/lib/pool/v4'
import { ConnectButton } from 'src/lib/wagmi/components/connect-button'
import { type EvmAddress, SushiSwapProtocol, TickMath } from 'sushi/evm'
import type { Hex } from 'viem'
import { getV4PositionRange } from '../../v4/[poolId]/(manage)/v4-position-range'
import type { ConcentratedPositionTableRow } from './columns'
import { ConcentratedPositionsTableView } from './concentrated-positions-table-view'
import { PositionRangeCell } from './position-range-cell'

function V4RangeCell({
  position,
  token0,
  token1,
}: Pick<V4PositionTableRow, 'position' | 'token0' | 'token1'>): ReactNode {
  const [invert, setInvert] = useState(false)
  const { data: pool, isLoading } = useV4PositionPool({
    position,
    token0,
    token1,
  })
  if (isLoading) return <SkeletonText fontSize="lg" />

  const { tickLower, tickUpper, liquidity } = position
  if (
    !pool ||
    tickLower >= tickUpper ||
    tickLower < TickMath.MIN_TICK ||
    tickUpper > TickMath.MAX_TICK
  ) {
    return '—'
  }
  const price = getV4PositionRange(pool, tickLower, tickUpper, invert)
  return (
    <PositionRangeCell
      range={price.range}
      lower={price.lower.displayValue}
      upper={price.upper.displayValue}
      current={price.currentPrice}
      baseSymbol={price.baseSymbol}
      quoteSymbol={price.quoteSymbol}
      isClosed={liquidity === 0n}
      onInvert={() => setInvert((previous) => !previous)}
    />
  )
}

interface V4ConcentratedPositionsTableProps {
  chainId: SushiSwapV4ChainId
  account: EvmAddress | undefined
  hideClosedPositions?: boolean
  tokenSymbols?: readonly string[]
  poolId?: Hex
  isRestoringWallet?: boolean
  title?: ReactNode
  actions?: ReactNode
}

export function V4ConcentratedPositionsTable({
  chainId,
  account,
  hideClosedPositions,
  tokenSymbols,
  poolId,
  isRestoringWallet = false,
  title,
  actions,
}: V4ConcentratedPositionsTableProps): ReactNode {
  const {
    rows: v4Rows,
    isLoading,
    isError,
    refetch,
  } = useV4PositionRows({
    chainId,
    account,
    hideClosedPositions,
    tokenSymbols,
    poolId,
  })
  const rows = useMemo<ConcentratedPositionTableRow[]>(
    () =>
      v4Rows.map(
        ({ position, token0, token1, feesUSD, isFeesLoading, href }) => ({
          chainId: position.chainId,
          protocol: SushiSwapProtocol.SUSHISWAP_V4,
          token0,
          token1,
          tokenId: position.tokenId.toString(),
          fee:
            position.pool.fee.__typename === 'TerminalStaticFee'
              ? position.pool.fee.rate
              : 'dynamic',
          href,
          range: (
            <V4RangeCell
              key={position.tokenId.toString()}
              position={position}
              token0={token0}
              token1={token1}
            />
          ),
          positionUSD: position.amountUSD ?? undefined,
          feesUSD: feesUSD ?? undefined,
          isFeesLoading,
        }),
      ),
    [v4Rows],
  )

  const tableLoading = isLoading || isRestoringWallet
  let fallback: ReactNode
  if (isError) {
    fallback = (
      <Message
        variant="destructive"
        className="flex items-center justify-between gap-3"
      >
        Couldn’t load positions.
        <Button size="sm" variant="secondary" onClick={() => void refetch()}>
          Try again
        </Button>
      </Message>
    )
  } else if (!account && !tableLoading) {
    fallback = (
      <div className="flex flex-col items-center gap-3 p-6 text-center text-muted-foreground">
        <p>Connect your wallet to view your positions.</p>
        <ConnectButton namespace="evm" />
      </div>
    )
  }

  return (
    <ConcentratedPositionsTableView
      rows={rows}
      isLoading={tableLoading}
      actions={actions}
      title={title}
      fallback={fallback}
      testId="v4-positions"
    />
  )
}
