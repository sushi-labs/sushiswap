'use client'

import { ChevronDownIcon } from '@heroicons/react/24/outline'
import { Button, Dialog, DialogTrigger } from '@sushiswap/ui'
import type { PropsWithChildren, ReactElement } from 'react'
import { useAccounts } from 'src/lib/wallet/hooks/use-accounts'
import { ActivityHistoryDialogContent } from '~evm/portfolio/_ui/portfolio-recent-activity/activity-history'

export function SwapWidgetCard({
  children,
  loading = false,
  hideHistory = false,
}: PropsWithChildren<{
  loading?: boolean
  hideHistory?: boolean
}>): ReactElement {
  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-4 rounded-3xl border border-accent bg-secondary px-4 pt-4 pb-8 md:px-12 md:pt-6 md:pb-9 [.swap-widget_&]:px-4 [.swap-widget_&]:pt-3 [.swap-widget_&]:pb-7 md:[.swap-widget_&]:px-8 md:[.swap-widget_&]:pt-5">
        {children}
      </div>
      {!loading && !hideHistory && <SwapHistoryDialog />}
    </div>
  )
}

function SwapHistoryDialog(): ReactElement {
  const { evm, svm, stellar } = useAccounts()

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="relative -mt-5 self-center dark:bg-muted dark:hover:bg-accent"
        >
          <ChevronDownIcon className="size-4" aria-hidden="true" />
          Show History
        </Button>
      </DialogTrigger>
      <ActivityHistoryDialogContent
        wallets={{
          evmAddress: evm.address,
          svmAddress: svm.address,
          stellarAddress: stellar.address,
        }}
      />
    </Dialog>
  )
}
