'use client'

import type { V4Pool } from '@sushiswap/graph-client/data-api'
import type { ReactElement } from 'react'
import { useV4PoolDensityChartData } from 'src/lib/pool/v4'
import { LiquidityDepthChart } from '~evm/[chainId]/pool/_ui/liquidity-depth-chart'

export function LiquidityDepthWidgetV4({
  pool,
}: {
  pool: V4Pool
}): ReactElement {
  const { chainId, address: poolId, token0, token1 } = pool

  const { series, currentPrice, isLoading } = useV4PoolDensityChartData({
    chainId,
    poolId,
    token0,
    token1,
    scope: 'depth',
  })

  return (
    <LiquidityDepthChart
      isLoading={isLoading}
      series={series}
      currentPrice={currentPrice}
      token0={token0}
      token1={token1}
    />
  )
}
