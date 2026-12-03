'use client'

import { hydrateV2Pool, type RawV2Pool } from '@sushiswap/graph-client/data-api'
import { type ReactElement, useMemo } from 'react'
import { LiquidityAllocationCard } from 'src/lib/components/liquidity-allocation-card'
import { Amount } from 'sushi'

interface PoolCompositionProps {
  pool: RawV2Pool
}

export function PoolComposition({
  pool: rawPool,
}: PoolCompositionProps): ReactElement {
  const [reserve0, reserve1] = useMemo(() => {
    const pool = hydrateV2Pool(rawPool)
    return [
      new Amount(pool.token0, pool.reserve0),
      new Amount(pool.token1, pool.reserve1),
    ]
  }, [rawPool])

  return (
    <LiquidityAllocationCard
      title="Pool Liquidity"
      amount0={reserve0}
      amount1={reserve1}
    />
  )
}
