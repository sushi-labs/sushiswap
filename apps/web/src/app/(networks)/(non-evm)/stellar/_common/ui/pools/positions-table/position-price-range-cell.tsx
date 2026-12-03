import { ArrowsRightLeftIcon } from '@heroicons/react/20/solid'
import { classNames, FormattedNumber, SkeletonText } from '@sushiswap/ui'
import { usePoolInfo } from '~stellar/_common/lib/hooks'
import { calculatePriceFromTick } from '~stellar/_common/lib/soroban'
import type { IPositionRowData } from './positions-table'

export const PositionPriceRangeCell = ({
  data,
}: {
  data: IPositionRowData
}) => {
  const { tickLower, tickUpper, token0, token1, pool, liquidity } = data
  const { data: poolInfo, isPending: isPendingPoolInfo } = usePoolInfo(pool)

  const closed = Number.parseFloat(liquidity) === 0
  const invalidRange = Boolean(tickLower >= tickUpper)
  const inRange = poolInfo
    ? tickLower <= poolInfo.tick && poolInfo.tick <= tickUpper
    : undefined

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <div
          className={classNames(
            invalidRange || inRange === false
              ? 'bg-red'
              : closed
                ? 'bg-muted-foreground'
                : 'bg-green',
            'size-2 shrink-0 rounded-full',
          )}
        />
        <span className="flex items-center gap-1 whitespace-nowrap text-sm tabular-nums text-primary">
          <FormattedNumber number={calculatePriceFromTick(tickLower)} />
          {token1.symbol}
          <ArrowsRightLeftIcon className="size-4 text-muted-foreground" />
          <FormattedNumber number={calculatePriceFromTick(tickUpper)} />

          {token1.symbol}
        </span>
      </div>
      <span className="flex items-center gap-1 whitespace-nowrap text-xs text-muted-foreground">
        Current:
        {isPendingPoolInfo || !poolInfo ? (
          <SkeletonText />
        ) : (
          <FormattedNumber number={calculatePriceFromTick(poolInfo.tick)} />
        )}
        {token1.symbol} per {token0.symbol}{' '}
      </span>
    </div>
  )
}
