import type { IPositionRowData } from './positions-table'

export const PositionCollectableFeesCell = ({
  data,
}: {
  data: IPositionRowData
}) => {
  const { feesToken0, feesToken1, token0, token1 } = data

  return (
    <div className="flex flex-col gap-1">
      <div className="whitespace-nowrap text-sm tabular-nums text-primary">{`${feesToken0.toString()} ${token0.symbol}`}</div>
      <div className="whitespace-nowrap text-sm tabular-nums text-primary">{`${feesToken1.toString()} ${token1.symbol}`}</div>
    </div>
  )
}
