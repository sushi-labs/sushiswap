import { Card, CardContent, Separator } from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import { LiquidityAllocationCard } from 'src/lib/components/liquidity-allocation-card'
import type { Amount } from 'sushi'
import type { EvmCurrency } from 'sushi/evm'

interface PositionManagementCardsProps {
  priceChart: ReactNode
  priceRange: ReactNode
  amount0?: Amount<EvmCurrency>
  amount1?: Amount<EvmCurrency>
  isLoading: boolean
  unwrap?: boolean
  children: ReactNode
}

export function PositionManagementCards({
  priceChart,
  priceRange,
  amount0,
  amount1,
  isLoading,
  unwrap,
  children,
}: PositionManagementCardsProps): ReactElement {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6">
      <Card
        variant="outline"
        className="min-w-0 self-start [container-type:inline-size]"
      >
        <CardContent className="!gap-4 !p-4 sm:!gap-5 sm:!p-6">
          {priceChart}
          <Separator />
          {priceRange}
        </CardContent>
      </Card>
      <div className="flex min-w-0 flex-col gap-6">
        <LiquidityAllocationCard
          title="Position Value"
          amount0={amount0}
          amount1={amount1}
          isLoading={isLoading}
          unwrap={unwrap}
        />
        {children}
      </div>
    </div>
  )
}
