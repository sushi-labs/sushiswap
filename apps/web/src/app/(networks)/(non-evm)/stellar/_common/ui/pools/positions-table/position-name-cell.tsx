import { formatFee } from '~stellar/_common/lib/utils/format'
import { LiquidityPairCell } from '../liquidity-pair-cell'
import type { IPositionRowData } from './positions-table'

export const PositionNameCell = ({ data }: { data: IPositionRowData }) => {
  const { token0, token1, fee } = data

  return (
    <LiquidityPairCell
      name={`${token0.symbol}/${token1.symbol}`}
      token0={token0}
      token1={token1}
      swapFee={formatFee(fee)}
    />
  )
}
