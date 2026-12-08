'use client'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  LinkInternal,
} from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { Connect } from 'src/lib/wagmi/systems/checker/connect'
import type { StellarContractAddress } from 'sushi/stellar'
import { usePoolInfo } from '~stellar/_common/lib/hooks/pool/use-pool-info'
import { usePoolInitialized } from '~stellar/_common/lib/hooks/pool/use-pool-initialized'
import {
  ManageLiquidityCard,
  PoolLiquidity,
} from '~stellar/_common/ui/pool-details'
import { MyPosition } from '~stellar/_common/ui/pool-details/my-position'
import { PoolPageLayout, PoolPageSkeleton } from './pool-page-layout'

export function PoolPage({
  address,
}: {
  address: StellarContractAddress
}): ReactElement {
  const {
    data: pool,
    isPending: isPendingPool,
    isFetching: isFetchingPool,
    error: poolError,
    refetch: refetchPool,
  } = usePoolInfo(address)

  // Check if pool is initialized
  const {
    data: initialized,
    isPending: isPendingInitialized,
    isFetching: isFetchingInitialized,
    error: initializedError,
    refetch: refetchInitialized,
  } = usePoolInitialized(address)

  const isPending = isPendingPool || isPendingInitialized
  const isFetching = isFetchingPool || isFetchingInitialized
  const hasError = poolError || initializedError

  // Show loading state while either query is loading
  if (isPending || isFetching) {
    return <PoolPageSkeleton />
  }

  // Show error state with retry button
  if (hasError) {
    const errorMessage =
      poolError?.message || initializedError?.message || 'Unknown error'
    return (
      <Card variant="outline" className="max-w-2xl">
        <CardHeader>
          <CardTitle>Error Loading Pool</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Failed to load pool data. This may be due to a temporary network
              issue.
            </p>
            <p className="text-sm text-red">{errorMessage}</p>
            <Button
              onClick={() => {
                refetchPool()
                refetchInitialized()
              }}
              disabled={isFetching}
              className="w-full"
              size="lg"
            >
              {isFetching ? 'Retrying...' : 'Retry'}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Pool data loaded but pool doesn't exist
  if (!pool) {
    return (
      <Card variant="outline" className="max-w-2xl">
        <CardHeader>
          <CardTitle>Pool Not Found</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This pool could not be found. It may not exist or may have been
              removed.
            </p>
            <LinkInternal href="/stellar/explore/pools">
              <Button className="w-full" size="lg" variant="ghost">
                Browse All Pools
              </Button>
            </LinkInternal>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Show initialization prompt if pool is not initialized
  // Only show this if we explicitly know initialized === false (not undefined or error)
  if (initialized === false) {
    return (
      <Card variant="outline" className="max-w-2xl">
        <CardHeader>
          <CardTitle>Pool Not Initialized</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This pool has been created but not yet initialized with a starting
              price. You need to initialize it by adding liquidity and setting
              the initial price ratio.
            </p>
            <p className="text-sm text-muted-foreground">
              Enter the desired token amounts to set the initial price for this
              pool.
            </p>
            <Connect namespace="stellar" fullWidth size="lg">
              <LinkInternal href="/stellar/pool/add">
                <Button className="w-full" size="lg">
                  Initialize Pool &amp; Add Liquidity
                </Button>
              </LinkInternal>
            </Connect>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <PoolPageLayout manageLiquidity={<ManageLiquidityCard pool={pool} />}>
      <PoolLiquidity pool={pool} />
      <MyPosition pool={pool} />
    </PoolPageLayout>
  )
}
