'use client'

import { ChevronRightIcon } from '@heroicons/react/20/solid'
import {
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@sushiswap/ui'
import { type ReactNode, useId } from 'react'
import { ActivityHistory } from './activity-history'
import { ActivityList } from './activity-list'
import {
  type PortfolioActivityWallets,
  usePortfolioActivity,
} from './use-portfolio-activity'

const PREVIEW_SIZE = 3

interface PortfolioRecentActivityProps {
  wallets: PortfolioActivityWallets
}

export function PortfolioActivityTab({
  wallets,
}: PortfolioRecentActivityProps): ReactNode {
  return (
    <Card
      variant="outline"
      className="bg-background p-4 lg:bg-secondary lg:p-6"
    >
      <h2 className="mb-2 text-lg font-medium text-primary">Activity</h2>
      <ActivityHistory wallets={wallets} />
    </Card>
  )
}

export function PortfolioRecentActivity({
  wallets,
}: PortfolioRecentActivityProps): ReactNode {
  const titleId = useId()
  const activity = usePortfolioActivity(wallets, PREVIEW_SIZE)
  const showTrigger =
    activity.query.hasNextPage ||
    Boolean(activity.query.data?.pages[0]?.events.length)

  return (
    <section aria-labelledby={titleId}>
      <Dialog>
        <Card
          variant="outline"
          className="bg-background p-4 lg:bg-secondary lg:px-6 lg:pt-5"
        >
          <div className="mb-2 flex min-h-9 items-center justify-between gap-2">
            <h2 id={titleId} className="text-lg font-medium text-primary">
              Recent activity
            </h2>
            {showTrigger && (
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1 text-muted-foreground"
                >
                  View all
                  <ChevronRightIcon className="size-4" aria-hidden="true" />
                </Button>
              </DialogTrigger>
            )}
          </div>
          <ActivityList activity={activity} />
        </Card>
        <DialogContent className="!flex max-h-[85dvh] flex-col overflow-hidden">
          <DialogHeader className="shrink-0">
            <DialogTitle>Activity</DialogTitle>
            <DialogDescription className="sr-only">
              Transactions for your connected wallets.
            </DialogDescription>
          </DialogHeader>
          <ActivityHistory wallets={wallets} inDialog />
        </DialogContent>
      </Dialog>
    </section>
  )
}
