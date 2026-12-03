import { useLocalStorage } from '@sushiswap/hooks'
import { useMemo } from 'react'
import { Amount } from 'sushi'
import type { PositionSummary } from '~stellar/_common/lib/hooks/position/use-my-position'
import type { IPositionRowData } from '~stellar/_common/ui/pools/positions-table/positions-table'
import type { PendingMigration } from '../types'

export const LegacyPositionPrincipalCell = ({
  data,
}: {
  data: IPositionRowData
}) => {
  const {
    tokenId,
    token0,
    token1,
    principalToken0,
    principalToken1,
    feesToken0,
    feesToken1,
  } = data
  const [pendingMigrations] = useLocalStorage<
    Record<PositionSummary['tokenId'], PendingMigration>
  >('stellar-pending-migrations', {})

  const pendingMigration = pendingMigrations[tokenId]

  const originalPrincipal0 = pendingMigration
    ? new Amount(token0, pendingMigration.principal0)
    : principalToken0
  const originalPrincipal1 = pendingMigration
    ? new Amount(token1, pendingMigration.principal1)
    : principalToken1

  const statusText = useMemo(() => {
    if (principalToken0.eq(0n) && principalToken1.eq(0n)) {
      if (feesToken0.eq(0n) && feesToken1.eq(0n)) {
        return 'Collected'
      } else {
        return 'Pending Collection'
      }
    }
    return null
  }, [principalToken0, principalToken1, feesToken0, feesToken1])

  return (
    <div className="flex flex-col gap-1">
      <div className="whitespace-nowrap text-sm tabular-nums text-primary">{`${originalPrincipal0.toString()} ${token0.symbol}`}</div>
      <div className="whitespace-nowrap text-sm tabular-nums text-primary">{`${originalPrincipal1.toString()} ${token1.symbol}`}</div>
      {statusText && (
        <span className="text-xs text-muted-foreground">
          Status: {statusText}
        </span>
      )}
    </div>
  )
}
