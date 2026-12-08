'use client'

import {
  Card,
  CardHeader,
  CardTitle,
  DataTable,
  SkeletonBox,
  SkeletonText,
} from '@sushiswap/ui'
import type { ColumnDef } from '@tanstack/react-table'
import type { ReactElement, ReactNode } from 'react'
import { ConnectButton } from 'src/lib/wagmi/components/connect-button'
import { useAccount } from 'src/lib/wallet/hooks/use-account'

export function PositionsTableCard({
  title,
  count,
  isLoading,
  actions,
  children,
}: {
  title: string
  count?: number
  isLoading: boolean
  actions?: ReactNode
  children: ReactNode
}): ReactElement {
  return (
    <Card
      className="!bg-transparent !border-transparent"
      aria-busy={isLoading || undefined}
    >
      <CardHeader className="!px-0 !py-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-h-5 items-center gap-2">
            <CardTitle>
              {title}
              {!isLoading && count !== undefined && (
                <span className="text-sm font-normal text-muted-foreground">
                  {' '}
                  ({count})
                </span>
              )}
            </CardTitle>
            {isLoading && (
              <SkeletonBox className="h-3 w-6" aria-hidden="true" />
            )}
          </div>
          {actions}
        </div>
      </CardHeader>
      {children}
    </Card>
  )
}

export function PositionsWalletPrompt({
  message,
  isLoading,
}: {
  message: string
  isLoading: boolean
}): ReactElement {
  return (
    <div className="flex min-h-[250px] flex-col items-center justify-center gap-2 px-4 text-center">
      {isLoading ? (
        <div
          className="flex w-full flex-col items-center gap-2"
          aria-hidden="true"
        >
          <SkeletonText fontSize="sm" align="center" className="max-w-64" />
          <SkeletonBox className="h-10 w-24 !rounded-full sm:w-32" />
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{message}</p>
          <ConnectButton namespace="stellar" />
        </>
      )}
    </div>
  )
}

export function PositionsTableSkeleton<TData>({
  title,
  columns,
  walletMessage,
}: {
  title: string
  columns: ColumnDef<TData, unknown>[]
  walletMessage: string
}): ReactElement {
  const account = useAccount('stellar')

  return (
    <PositionsTableCard title={title} isLoading>
      {account ? (
        <div inert>
          <DataTable
            columns={columns}
            data={[]}
            loading
            pagination
            thClassName="whitespace-nowrap"
          />
        </div>
      ) : (
        <PositionsWalletPrompt message={walletMessage} isLoading />
      )}
    </PositionsTableCard>
  )
}
