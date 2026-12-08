import { Card, Separator, SkeletonText } from '@sushiswap/ui'
import { type ReactElement, useMemo } from 'react'
import { Amount, formatUSD } from 'sushi'
import { usePrice } from '~evm/_common/ui/price-provider/price-provider/use-price'
import type { PoolInfo } from '~stellar/_common/lib/types/pool.type'
import { useStellarWallet } from '~stellar/providers'
import { useMyPosition } from '../../lib/hooks/position/use-my-position'
import { CollectFeesBox } from './collect-fees-box'
import { LiquidityItem } from './liquidity-item'

interface MyPositionProps {
  pool: PoolInfo
}

export function MyPosition({ pool }: MyPositionProps): ReactElement {
  const { connectedAddress } = useStellarWallet()

  const {
    isLoading: isLoadingPositions,
    positions,
    error,
  } = useMyPosition({
    userAddress: connectedAddress ?? undefined,
    poolAddress: pool.address,
    excludeDust: true,
  })
  const { data: priceToken0, isLoading: isLoadingPriceToken0 } = usePrice({
    chainId: pool.token0.chainId,
    address: pool.token0.address,
  })
  const { data: priceToken1, isLoading: isLoadingPriceToken1 } = usePrice({
    chainId: pool.token1.chainId,
    address: pool.token1.address,
  })

  const isLoading =
    isLoadingPositions || isLoadingPriceToken0 || isLoadingPriceToken1

  // Extract principal token amounts from aggregated positions
  const actualAmounts = useMemo(() => {
    return positions.reduce(
      (acc, cur) => ({
        token0: acc.token0.add(cur.principalToken0),
        token1: acc.token1.add(cur.principalToken1),
      }),
      {
        token0: new Amount(pool.token0, 0n),
        token1: new Amount(pool.token1, 0n),
      },
    )
  }, [positions, pool.token0, pool.token1])

  const token0UsdValue =
    Number(actualAmounts.token0.toString()) * Number(priceToken0 ?? 0)

  const token1UsdValue =
    Number(actualAmounts.token1.toString()) * Number(priceToken1 ?? 0)

  const isEmpty = !isLoading && positions.length === 0

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Card
        variant="outline"
        className="min-w-0 space-y-4 p-5 text-primary"
        aria-busy={isLoading}
      >
        <div className="space-y-2">
          <h3 className="text-sm text-muted-foreground">My Position</h3>
          <div className="break-words text-2xl font-medium sm:text-3xl">
            {isLoading ? (
              <SkeletonText fontSize="2xl" className="max-w-44" />
            ) : (
              formatUSD(isEmpty ? 0 : token0UsdValue + token1UsdValue)
            )}
          </div>
        </div>
        {!isEmpty && error && (
          <p className="text-sm text-red">
            Error loading position: {error.message}
          </p>
        )}
        <LiquidityItem
          isLoading={isLoading}
          token={pool.token0}
          amount={isEmpty ? '0.0' : actualAmounts.token0.toString()}
          usdAmount={isEmpty ? '0.0' : token0UsdValue.toFixed(2)}
        />
        <Separator />
        <LiquidityItem
          isLoading={isLoading}
          token={pool.token1}
          amount={isEmpty ? '0.0' : actualAmounts.token1.toString()}
          usdAmount={isEmpty ? '0.0' : token1UsdValue.toFixed(2)}
        />
        {isEmpty && !connectedAddress && (
          <p className="text-center text-sm text-muted-foreground">
            Connect your wallet to view your position
          </p>
        )}
      </Card>
      {isEmpty ? null : <CollectFeesBox pool={pool} />}
    </div>
  )
}
