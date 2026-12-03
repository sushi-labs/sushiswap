import { SkeletonText } from '@sushiswap/ui'
import { formatPercent } from 'sushi'
import { usePoolOwnership } from '~stellar/_common/lib/hooks/position/use-position-pool-ownership'
import type { IPositionRowData } from './positions-table'

export const PositionSizeCell = ({ data }: { data: IPositionRowData }) => {
  const { pool } = data
  const { data: ownership, isLoading } = usePoolOwnership({
    pairAddress: pool,
    token0: data.token0,
    token1: data.token1,
    reserve0: data.principalToken0.amount,
    reserve1: data.principalToken1.amount,
  })

  if (isLoading || ownership === undefined) {
    return <SkeletonText fontSize="lg" />
  }

  return (
    <div className="flex items-center gap-1">
      <div className="flex flex-col gap-0.5">
        <span className="whitespace-nowrap text-sm font-medium tabular-nums text-primary">
          {formatPercent(Number(ownership.ownership))}
        </span>
      </div>
    </div>
  )
}
