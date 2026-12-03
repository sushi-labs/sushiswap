import type { ReactElement } from 'react'
import { LiquidityAllocationCard } from 'src/lib/components/liquidity-allocation-card'
import { Amount } from 'sushi'
import type { PoolInfo } from '~stellar/_common/lib/types/pool.type'

interface PoolLiquidityProps {
  pool: PoolInfo
  isLoading?: boolean
}

export function PoolLiquidity({
  pool,
  isLoading = false,
}: PoolLiquidityProps): ReactElement {
  const { token0, token1, reserves } = pool

  return (
    <LiquidityAllocationCard
      title="Pool Liquidity"
      amount0={new Amount(token0, BigInt(reserves.token0.amount))}
      amount1={new Amount(token1, BigInt(reserves.token1.amount))}
      isLoading={isLoading}
    />
  )
}
