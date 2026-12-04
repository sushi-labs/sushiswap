import type { ReactNode } from 'react'
import { LaunchpadCard } from '../_common/launchpad-card'

export function MetricCard({
  label,
  value,
  detail,
}: {
  label: string
  value: ReactNode
  detail?: ReactNode
}) {
  return (
    <LaunchpadCard className="p-4" fullWidth>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-1 text-xl font-semibold tracking-tight text-primary">
        {value}
      </div>
      {detail ? (
        <div className="mt-1 text-xs text-muted-foreground">{detail}</div>
      ) : null}
    </LaunchpadCard>
  )
}
