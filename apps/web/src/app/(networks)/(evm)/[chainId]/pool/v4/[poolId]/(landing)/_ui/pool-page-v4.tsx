'use client'

import { hydrateV4Pool, type RawV4Pool } from '@sushiswap/graph-client/data-api'
import { Container, Separator } from '@sushiswap/ui'
import { type ReactElement, useMemo } from 'react'
import { LiquidityAllocationCard } from 'src/lib/components/liquidity-allocation-card'
import { Amount } from 'sushi'
import { PoolStatisticsCharts } from '~evm/[chainId]/pool/_ui/pool-statistics-charts'
import { PoolStatsCard } from '~evm/[chainId]/pool/_ui/pool-stats-card'
import { LiquidityDepthWidgetV4 } from './liquidity-depth-widget-v4'
import { PoolTransactionsV4 } from './pool-transactions-v4'

export function PoolPageV4({
  pool: rawPool,
}: {
  pool: RawV4Pool
}): ReactElement {
  const pool = useMemo(() => hydrateV4Pool(rawPool), [rawPool])
  const amount0 = useMemo(() => new Amount(pool.token0, pool.reserve0), [pool])
  const amount1 = useMemo(() => new Amount(pool.token1, pool.reserve1), [pool])

  return (
    <Container
      maxWidth="7xl"
      className="flex flex-col gap-4 md:pt-8 border-t border-transparent md:border-accent"
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_45%]">
        <PoolStatisticsCharts
          pool={pool}
          depthChart={<LiquidityDepthWidgetV4 pool={pool} />}
        />
        <div className="flex flex-col gap-6">
          <LiquidityAllocationCard
            title="Pool Liquidity"
            amount0={amount0}
            amount1={amount1}
            valuesUSD={[pool.reserve0USD, pool.reserve1USD]}
            totalUSD={pool.liquidityUSD}
            unwrap={false}
          />
          <PoolStatsCard stats={pool} />
        </div>
      </div>
      <div className="py-4">
        <Separator />
      </div>
      <PoolTransactionsV4 pool={pool} />
    </Container>
  )
}
