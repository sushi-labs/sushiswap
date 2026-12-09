'use client'

import type {
  SushiSwapV4ChainId,
  V4Position,
} from '@sushiswap/graph-client/data-api'
import { useMemo } from 'react'
import type { EvmAddress, EvmCurrency } from 'sushi/evm'
import { usePrices } from '~evm/_common/ui/price-provider/price-provider/use-prices'
import { getV4PositionFeesUsd } from './position-fees-usd'
import { useV4Positions } from './use-v4-positions'
import {
  filterV4Positions,
  getV4PositionCurrencies,
  getV4PositionHref,
  type V4PositionFilters,
} from './v4-position-rows'

export interface V4PositionTableRow {
  position: V4Position
  token0: EvmCurrency
  token1: EvmCurrency
  feesUSD: number | null
  isFeesLoading: boolean
  href: string
}

interface UseV4PositionRowsResult {
  rows: V4PositionTableRow[]
  isLoading: boolean
  isError: boolean
  refetch: ReturnType<typeof useV4Positions>['refetch']
}

export function useV4PositionRows({
  chainId,
  account,
  poolId,
  tokenSymbols,
  hideClosedPositions,
}: V4PositionFilters & {
  chainId: SushiSwapV4ChainId
  account: EvmAddress | undefined
}): UseV4PositionRowsResult {
  const {
    data: positions,
    isLoading,
    isError,
    refetch,
  } = useV4Positions({
    chainId,
    account,
  })
  const { data: prices, isLoading: isPricesLoading } = usePrices({
    chainId,
    enabled: Boolean(positions?.length),
  })
  const rows = useMemo(
    () =>
      filterV4Positions(positions ?? [], {
        poolId,
        tokenSymbols,
        hideClosedPositions,
      }).map((position): V4PositionTableRow => {
        const [token0, token1] = getV4PositionCurrencies(position)
        return {
          position,
          token0,
          token1,
          feesUSD: getV4PositionFeesUsd(position, prices?.get),
          isFeesLoading: Boolean(position.pendingFees && isPricesLoading),
          href: getV4PositionHref(position, !poolId),
        }
      }),
    [
      positions,
      poolId,
      tokenSymbols,
      hideClosedPositions,
      prices,
      isPricesLoading,
    ],
  )
  return { rows, isLoading, isError, refetch }
}
