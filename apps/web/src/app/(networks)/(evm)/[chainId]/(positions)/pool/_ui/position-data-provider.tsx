'use client'

import {
  isSushiSwapV4ChainId,
  type PoolChainId,
} from '@sushiswap/graph-client/data-api'
import { createContext, type ReactNode, useContext, useMemo } from 'react'
import { useSushiV2UserPositions } from 'src/lib/hooks/api/use-sushi-v2-user-positions'
import { useV4Positions } from 'src/lib/pool/v4'
import { useConcentratedLiquidityPositions } from 'src/lib/wagmi/hooks/positions/hooks/use-concentrated-liquidity-positions'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { isSushiSwapV2ChainId, isSushiSwapV3ChainId } from 'sushi/evm'
import { usePrices } from '~evm/_common/ui/price-provider/price-provider/use-prices'
import { usePositionFilters } from './position-filters-provider'

function useSelectedPositions(chainId: PoolChainId) {
  const account = useAccount('evm')
  const {
    state: { tab },
  } = usePositionFilters()
  const all = tab === 'all'
  const v2ChainId =
    (all || tab === 'v2') && isSushiSwapV2ChainId(chainId) ? chainId : undefined
  const v3ChainId =
    (all || tab === 'v3') && isSushiSwapV3ChainId(chainId) ? chainId : undefined
  const v4ChainId =
    (all || tab === 'v4') && isSushiSwapV4ChainId(chainId) ? chainId : undefined
  const v3ChainIds = useMemo(() => (v3ChainId ? [v3ChainId] : []), [v3ChainId])

  const v2 = useSushiV2UserPositions({ user: account, chainId: v2ChainId })
  const v3 = useConcentratedLiquidityPositions({
    account: v3ChainId ? account : undefined,
    chainIds: v3ChainIds,
  })
  const v4 = useV4Positions({ account, chainId: v4ChainId })
  const prices = usePrices({
    chainId: account ? (v4ChainId ?? (all ? v3ChainId : undefined)) : undefined,
  })

  function refetch(): void {
    if (v2.isError) void v2.refetch()
    if (v3.isError) void v3.refetch()
    if (v4.isError) void v4.refetch()
  }

  return {
    account,
    v4ChainId,
    v2Positions: v2.data,
    v3Positions: v3.data,
    v4Positions: v4.data,
    prices: prices.data,
    isPricesLoading: prices.isLoading,
    isPricesError: prices.isError,
    isV3Loading: v3.isInitialLoading,
    isV3Error: v3.isError,
    isV4Loading: v4.isLoading,
    isV4Error: v4.isError,
    isLoading: v2.isLoading || v3.isInitialLoading || v4.isLoading,
    isError: v2.isError || v3.isError || v4.isError,
    refetch,
  }
}

const PositionDataContext = createContext<
  ReturnType<typeof useSelectedPositions> | undefined
>(undefined)

export function PositionDataProvider({
  chainId,
  children,
}: {
  chainId: PoolChainId
  children: ReactNode
}): ReactNode {
  const positions = useSelectedPositions(chainId)
  return (
    <PositionDataContext.Provider value={positions}>
      {children}
    </PositionDataContext.Provider>
  )
}

export function usePositionData() {
  const positions = useContext(PositionDataContext)
  if (!positions) throw new Error('PositionDataProvider is required')
  return positions
}
