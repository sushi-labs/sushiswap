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
    <div className="mx-auto flex w-full max-w-[32.5rem] flex-col">
      <div className="flex flex-col gap-4 rounded-3xl border border-accent bg-secondary px-4 pt-3 pb-7 md:px-8 md:pt-5">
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
          variant="blank"
          className="relative text-xs -mt-5 self-center border border-accent bg-control hover:bg-muted dark:hover:bg-accent"
        >
          <ChevronDownIcon className="size-3.5" aria-hidden="true" />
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
