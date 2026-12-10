'use client'

import { Button, Message } from '@sushiswap/ui'
import { type ReactNode, useMemo } from 'react'
import { usePoolFilters } from 'src/app/(networks)/_ui/pools-filters-provider'
import { getTokensFromPool } from 'src/lib/hooks/use-tokens-from-pool'
import { getV4PositionRows } from 'src/lib/pool/v4'
import { type EvmChainId, getEvmChainById } from 'sushi/evm'
import type { ConcentratedPositionTableRow } from '~evm/[chainId]/pool/_ui/concentrated-positions-table/columns'
import {
  filterV3Positions,
  getV3PositionTableRow,
} from '~evm/[chainId]/pool/_ui/concentrated-positions-table/concentrated-positions-table'
import { ConcentratedPositionsTableView } from '~evm/[chainId]/pool/_ui/concentrated-positions-table/concentrated-positions-table-view'
import { getV4ConcentratedPositionRow } from '~evm/[chainId]/pool/_ui/concentrated-positions-table/v4-concentrated-positions-table'
import { usePositionData } from './position-data-provider'
import { usePositionFilters } from './position-filters-provider'

export function AllPositionsTable({
  chainId,
}: {
  chainId: EvmChainId
}): ReactNode {
  const { tokenSymbols } = usePoolFilters()
  const {
    state: { hideClosedPositions },
  } = usePositionFilters()
  const {
    v2Positions,
    v3Positions,
    v4Positions,
    prices,
    isPricesLoading,
    isLoading,
    isError,
    refetch,
  } = usePositionData()

  const chainKey = getEvmChainById(chainId).key
  const v2Rows = useMemo(() => {
    const symbols = new Set(
      tokenSymbols.map((symbol) => symbol.trim().toLowerCase()).filter(Boolean),
    )
    const rows: ConcentratedPositionTableRow[] = []
    for (const { pool, value } of v2Positions ?? []) {
      const { token0, token1 } = getTokensFromPool(pool)
      if (
        symbols.size &&
        ![token0, token1, pool.token0, pool.token1].some((token) =>
          symbols.has(token.symbol.toLowerCase()),
        )
      ) {
        continue
      }

      rows.push({
        chainId: pool.chainId,
        protocol: pool.protocol,
        token0,
        token1,
        fee: pool.swapFee * 1_000_000,
        href: `/${chainKey}/pool/v2/${pool.address}/add`,
        range: '—',
        positionUSD: value,
        feesUSD: undefined,
      })
    }
    return rows
  }, [chainKey, tokenSymbols, v2Positions])
  const v3Rows = useMemo(
    () =>
      filterV3Positions(v3Positions ?? [], {
        hideClosedPositions,
        tokenSymbols,
      }).map((position) => getV3PositionTableRow(position)),
    [hideClosedPositions, tokenSymbols, v3Positions],
  )
  const v4Rows = useMemo(
    () =>
      getV4PositionRows(
        v4Positions ?? [],
        { hideClosedPositions, tokenSymbols, fromAllPositions: true },
        prices?.get,
        isPricesLoading,
      ).map(getV4ConcentratedPositionRow),
    [hideClosedPositions, isPricesLoading, prices, tokenSymbols, v4Positions],
  )
  const rows = useMemo(
    () => [...v2Rows, ...v3Rows, ...v4Rows],
    [v2Rows, v3Rows, v4Rows],
  )

  const hasRows = rows.length > 0
  const error = isError ? (
    <Message
      role="alert"
      variant="destructive"
      size="sm"
      className="flex items-center justify-between gap-3 !px-3 !py-2"
    >
      Couldn’t load all positions.
      <Button size="sm" variant="secondary" onClick={refetch}>
        Try again
      </Button>
    </Message>
  ) : null

  return (
    <>
      {hasRows || isLoading ? error : null}
      {hasRows && isLoading ? (
        <p role="status" className="px-3 pt-1 text-sm text-muted-foreground">
          Loading more positions…
        </p>
      ) : null}
      <ConcentratedPositionsTableView
        rows={rows}
        isLoading={isLoading && !hasRows}
        fallback={!hasRows && !isLoading ? error : undefined}
        testId="all-positions"
      />
    </>
  )
}
