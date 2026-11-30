import { Card } from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'

export const VAULT_CHART_HEIGHT = 240

export function VaultMetricCard({
  title,
  value,
  action,
  children,
}: {
  title: string
  value: string
  action?: ReactNode
  children: ReactNode
}): ReactElement {
  return (
    <Card variant="outline" className="min-w-0 space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xs text-muted-foreground sm:text-sm">{title}</h2>
          <p className="text-2xl tabular-nums sm:text-3xl">{value}</p>
        </div>
        {action}
      </div>
      {children}
    </Card>
  )
}
