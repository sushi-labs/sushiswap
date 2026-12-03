import type { IPositionRowData } from '~stellar/_common/ui/pools/positions-table/positions-table'

export const LegacyPositionCollectableCell = ({
  data,
}: {
  data: IPositionRowData
}) => {
  const { token0, token1, feesToken0, feesToken1 } = data

  return (
    <div className="flex flex-col gap-1">
      <div className="whitespace-nowrap text-sm tabular-nums text-primary">{`${feesToken0.toString()} ${token0.symbol}`}</div>
      <div className="whitespace-nowrap text-sm tabular-nums text-primary">{`${feesToken1.toString()} ${token1.symbol}`}</div>
    </div>
  )
}
