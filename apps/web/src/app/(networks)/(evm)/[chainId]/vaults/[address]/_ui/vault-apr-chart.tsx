import type { VaultV1 } from '@sushiswap/graph-client/data-api'
import type { ReactElement } from 'react'
import {
  VaultHistoryChart,
  type VaultHistoryPoint,
} from './vault-history-chart'

export type VaultAprPoint = VaultHistoryPoint

export function VaultAprChart({
  apr,
  history,
  token0,
}: {
  apr: number
  history: VaultAprPoint[]
  token0: VaultV1['token0']
}): ReactElement {
  return (
    <VaultHistoryChart
      metric="apr"
      value={apr}
      history={history}
      token0={token0}
    />
  )
}
