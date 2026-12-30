import { Button, SkeletonBox, SkeletonCircle } from '@sushiswap/ui'
import type { ReactNode } from 'react'
import { ActivityRow } from './activity-row'
import type { PortfolioActivityState } from './use-portfolio-activity'

function ActivitySkeleton(): ReactNode {
  return (
    <div className="flex flex-col divide-y divide-accent" role="status">
      <span className="sr-only">Loading portfolio activity</span>
      {new Array(10).fill(null).map((_, index) => (
        <div
          key={index}
          className="flex min-h-14 items-center gap-3 py-2"
          aria-hidden="true"
        >
          <SkeletonCircle radius={36} />
          <div className="flex flex-1 flex-col gap-1.5">
            <SkeletonBox className="h-3 w-20" />
            <SkeletonBox className="h-2.5 w-16" />
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <SkeletonBox className="h-3 w-14" />
            <SkeletonBox className="h-2.5 w-10" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ActivityList({
  activity: { query, hasWallet },
}: {
  activity: PortfolioActivityState
}): ReactNode {
  if (query.isLoading) return <ActivitySkeleton />

  if (query.isLoadingError) {
    return (
      <div className="flex items-center justify-between gap-2 py-3">
        <p role="status" className="text-sm text-muted-foreground">
          Unable to load activity.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void query.refetch()}
        >
          Retry
        </Button>
      </div>
    )
  }

  const events = query.data?.pages.flatMap((page) => page.events) ?? []
  if (events.length > 0) {
    return (
      <ul className="divide-y divide-accent">
        {events.map((event) => (
          <ActivityRow key={event.id} event={event} />
        ))}
      </ul>
    )
  }

  return (
    <p className="py-3 text-sm text-muted-foreground text-center">
      {hasWallet
        ? query.hasNextPage
          ? 'No activity on this page.'
          : 'No recent activity.'
        : 'Connect a wallet to see your activity.'}
    </p>
  )
}
