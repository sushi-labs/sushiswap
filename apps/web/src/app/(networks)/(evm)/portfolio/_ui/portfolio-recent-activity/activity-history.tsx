import {
  Button,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Loader,
} from '@sushiswap/ui'
import { type ReactNode, useEffect, useRef } from 'react'
import { ActivityList } from './activity-list'
import {
  type PortfolioActivityWallets,
  usePortfolioActivity,
} from './use-portfolio-activity'

const PAGE_SIZE = 20

export function ActivityHistoryDialogContent({
  wallets,
}: {
  wallets: PortfolioActivityWallets
}): ReactNode {
  return (
    <DialogContent className="!flex max-h-[85dvh] flex-col overflow-hidden">
      <DialogHeader className="shrink-0">
        <DialogTitle>Activity</DialogTitle>
        <DialogDescription className="sr-only">
          Transactions for your connected wallets.
        </DialogDescription>
      </DialogHeader>
      <ActivityHistory wallets={wallets} inDialog />
    </DialogContent>
  )
}

export function ActivityHistory({
  wallets,
  inDialog = false,
}: {
  wallets: PortfolioActivityWallets
  inDialog?: boolean
}): ReactNode {
  const activity = usePortfolioActivity(wallets, PAGE_SIZE)
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
  } = activity.query
  const pageCount = data?.pages.length ?? 0
  const scrollRegion = useRef<HTMLDivElement>(null)
  const sentinel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const target = sentinel.current
    const root = inDialog ? scrollRegion.current : null
    if (
      !target ||
      (inDialog && !root) ||
      !pageCount ||
      !hasNextPage ||
      isFetching ||
      isFetchNextPageError
    )
      return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        observer.disconnect()
        void fetchNextPage({ cancelRefetch: false })
      },
      { root, rootMargin: '0px 0px 120px' },
    )

    observer.observe(target)
    return () => observer.disconnect()
  }, [
    fetchNextPage,
    hasNextPage,
    inDialog,
    isFetching,
    isFetchNextPageError,
    pageCount,
  ])

  return (
    <div
      ref={scrollRegion}
      className={inDialog ? 'scroll min-h-0 overscroll-contain' : undefined}
      role="region"
      aria-label="Activity history"
      tabIndex={inDialog ? 0 : undefined}
    >
      <ActivityList activity={activity} />
      {hasNextPage && (
        <div ref={sentinel} className="flex min-h-px justify-center">
          {isFetchingNextPage && (
            <span
              role="status"
              className="flex items-center gap-2 py-3 text-sm text-muted-foreground"
            >
              <Loader width={16} height={16} aria-hidden="true" /> Loading more
              activity…
            </span>
          )}
          {isFetchNextPageError && !isFetchingNextPage && (
            <div className="flex flex-wrap items-center justify-center gap-2 py-3">
              <p role="status" className="text-sm text-muted-foreground">
                Unable to load more activity.
              </p>
              <Button
                variant="outline"
                size="sm"
                disabled={isFetching}
                onClick={() => void fetchNextPage({ cancelRefetch: false })}
              >
                Retry
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
