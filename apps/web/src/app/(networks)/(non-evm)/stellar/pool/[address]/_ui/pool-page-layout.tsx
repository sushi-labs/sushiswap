'use client'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Separator,
  SkeletonBox,
  SkeletonCircle,
  SkeletonText,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import { LiquidityAllocationCard } from 'src/lib/components/liquidity-allocation-card'
import { CurrencyInputSkeleton } from 'src/lib/wagmi/components/web3-input/currency/currency-input-skeleton'
import { useWalletConnection } from 'src/lib/wallet/hooks/use-wallet-connection'

export function PoolPageLayout({
  manageLiquidity,
  children,
  isLoading,
}: {
  manageLiquidity: ReactNode
  children: ReactNode
  isLoading?: boolean
}): ReactElement {
  return (
    <div
      aria-busy={isLoading}
      className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,1fr)_45%]"
    >
      {manageLiquidity}
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </div>
  )
}

export function PoolPageSkeleton(): ReactElement {
  const { isConnected } = useWalletConnection('stellar')

  return (
    <>
      <span role="status" className="sr-only">
        Loading pool details
      </span>
      <PoolPageLayout
        isLoading
        manageLiquidity={<ManageLiquiditySkeleton isConnected={isConnected} />}
      >
        <LiquidityAllocationCard title="Pool Liquidity" isLoading />
        <PoolPositionSkeleton isConnected={isConnected} />
      </PoolPageLayout>
    </>
  )
}

function ManageLiquiditySkeleton({
  isConnected,
}: {
  isConnected: boolean
}): ReactElement {
  return (
    <Card variant="outline" className="min-w-0" aria-hidden="true">
      <CardHeader>
        <CardTitle>Manage Liquidity</CardTitle>
      </CardHeader>
      <Tabs defaultValue="add" className="w-full">
        <div className="px-6">
          <TabsList className="!flex">
            <TabsTrigger value="add" disabled className="flex-1">
              Add
            </TabsTrigger>
            <TabsTrigger value="remove" disabled className="flex-1">
              Remove
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="add">
          <CardHeader>
            <CardTitle>Add Liquidity</CardTitle>
            <CardDescription>
              Enter a token amount to calculate the paired amount.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isConnected && <LiquidityFormSkeleton />}
              <SkeletonBox className="h-11 w-full !rounded-full" />
            </div>
          </CardContent>
        </TabsContent>
      </Tabs>
    </Card>
  )
}

function LiquidityFormSkeleton(): ReactElement {
  return (
    <>
      <Card variant="outline">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <SkeletonText className="max-w-20" />
            <SkeletonBox className="h-5 w-9 shrink-0 !rounded-full" />
          </div>
          <SkeletonText className="max-w-72" />
        </CardHeader>
      </Card>
      <CurrencyInputSkeleton className="rounded-2xl border border-accent bg-muted p-4" />
      <div className="flex justify-center">
        <SkeletonCircle radius={32} />
      </div>
      <CurrencyInputSkeleton className="rounded-2xl border border-accent bg-muted p-4" />
      <div className="flex flex-wrap gap-2">
        {['w-24', 'w-12', 'w-14', 'w-16', 'w-32', 'w-36'].map((width) => (
          <SkeletonBox key={width} className={`h-9 ${width} !rounded-full`} />
        ))}
      </div>
      {['Min Price', 'Max Price'].map((label) => (
        <div
          key={label}
          className="rounded-2xl border border-accent bg-muted p-4"
        >
          <div className="text-sm text-muted-foreground">{label}</div>
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1">
              <SkeletonText fontSize="2xl" className="max-w-36" />
            </div>
            <SkeletonCircle radius={32} />
            <SkeletonCircle radius={32} />
          </div>
        </div>
      ))}
      <Card variant="outline" className="min-w-0">
        <CardHeader>
          <CardTitle>Liquidity Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <SkeletonBox className="h-56 w-full" />
        </CardContent>
      </Card>
    </>
  )
}

function PoolPositionSkeleton({
  isConnected,
}: {
  isConnected: boolean
}): ReactElement {
  return (
    <Card
      variant="outline"
      className="min-w-0 space-y-4 p-5 text-primary"
      aria-hidden="true"
    >
      <div className="space-y-2">
        <h3 className="text-sm text-muted-foreground">My Position</h3>
        <SkeletonText fontSize="2xl" className="max-w-44" />
      </div>
      <PositionRowSkeleton />
      <Separator />
      <PositionRowSkeleton />
      {!isConnected && (
        <SkeletonText fontSize="sm" align="center" className="max-w-56" />
      )}
    </Card>
  )
}

function PositionRowSkeleton(): ReactElement {
  return (
    <div className="flex items-center gap-3">
      <SkeletonCircle radius={36} />
      <div className="min-w-0 flex-1">
        <SkeletonText className="max-w-12" />
        <SkeletonText fontSize="sm" className="max-w-24" />
      </div>
      <div className="w-16 shrink-0">
        <SkeletonText />
      </div>
    </div>
  )
}
