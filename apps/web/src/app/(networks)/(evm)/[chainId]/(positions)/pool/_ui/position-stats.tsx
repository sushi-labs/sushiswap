'use client'
import type { PoolChainId } from '@sushiswap/graph-client/data-api'
import { useIsMounted } from '@sushiswap/hooks'
import { Card, CardContent } from '@sushiswap/ui'
import { useMemo } from 'react'
import { DataItem } from 'src/app/(networks)/(evm)/_common/ui/data-item'
import { useClaimableRewards } from 'src/lib/hooks/react-query/rewards/use-claimable-rewards'
import { filterV4Positions } from 'src/lib/pool/v4'
import { useConcentratedLiquidityPositions } from 'src/lib/wagmi/hooks/positions/hooks/use-concentrated-liquidity-positions'
import { formatUSD, getChainById } from 'sushi'
import { isEvmTestnetChainId, SushiSwapV3ChainIds } from 'sushi/evm'
import { useConnection } from 'wagmi'
import { ClaimableFeesDialog } from './claim-fees/claimable-fees-dialog'
import { getV4FeeSummary } from './claim-fees/claimable-v4-fees'
import { ClaimableRewardsDialog } from './claim-rewards/claimable-rewards-dialog'
import { usePositionData } from './position-data-provider'
import { usePositionFilters } from './position-filters-provider'

const CLAIM_SUPPORTED_CHAIN_IDS = SushiSwapV3ChainIds.filter(
  (chainId) => !isEvmTestnetChainId(chainId),
)

function sumPositionValues(values: (number | null)[]): number | null {
  let total = 0
  for (const value of values) {
    if (value === null) return null
    total += value
  }
  return total
}

export const PositionStats = ({ chainId }: { chainId: PoolChainId }) => {
  const { address: rewardsAccount, isConnecting } = useConnection()
  const isMounted = useIsMounted()
  const {
    data: rewardsByChain,
    isLoading: isRewardsLoading,
    isError: isRewardsError,
  } = useClaimableRewards({ account: rewardsAccount })
  const rewards = useMemo(
    () => (rewardsByChain ? Object.values(rewardsByChain) : []),
    [rewardsByChain],
  )
  const totalUnclaimedRewards = rewards.reduce(
    (total, reward) => total + reward.totalRewardsUSD,
    0,
  )
  const isRewardsPending = isRewardsLoading || isConnecting || !isMounted
  const {
    state: { tab, hideClosedPositions },
  } = usePositionFilters()
  const isAll = tab === 'all'
  const chainName = getChainById(chainId).name
  const {
    account,
    v4ChainId,
    v2Positions,
    v3Positions,
    v4Positions,
    prices,
    isPricesLoading,
    isPricesError,
    isV3Loading,
    isV3Error,
    isV4Loading,
    isV4Error,
    isLoading: positionLoading,
    isError: positionError,
  } = usePositionData()
  const {
    data: allV3Positions,
    isInitialLoading: isAllV3PositionsLoading,
    isError: isAllV3PositionsError,
  } = useConcentratedLiquidityPositions({
    account: tab === 'v2' || tab === 'v3' ? account : undefined,
    chainIds: CLAIM_SUPPORTED_CHAIN_IDS,
  })

  const totalPosValue = useMemo(() => {
    const v2Value = v2Positions?.reduce((acc, pos) => acc + pos.value, 0) ?? 0
    const v3Value =
      v3Positions
        ?.filter((pos) => !hideClosedPositions || pos.liquidity !== 0n)
        .reduce((acc, pos) => acc + pos.position.positionUSD, 0) ?? 0
    const v4Value = sumPositionValues(
      filterV4Positions(v4Positions ?? [], { hideClosedPositions }).map(
        (pos) => (pos.liquidity === 0n ? 0 : pos.amountUSD),
      ),
    )
    return v4Value === null ? null : v2Value + v3Value + v4Value
  }, [v2Positions, v3Positions, v4Positions, hideClosedPositions])

  const v4FeeSummary = useMemo(
    () =>
      getV4FeeSummary({
        chainId: v4ChainId,
        owner: account,
        positions: v4Positions,
        getPrice: prices?.get,
      }),
    [v4ChainId, account, v4Positions, prices],
  )
  const v3FeePositions = isAll ? v3Positions : allV3Positions
  const v3TotalUnclaimedFees = useMemo(
    () =>
      v3FeePositions?.reduce(
        (acc, pos) => acc + pos.position.unclaimedUSD,
        0,
      ) ?? 0,
    [v3FeePositions],
  )
  const totalUnclaimedFees =
    v4FeeSummary.totalFeesUSD === null
      ? null
      : v3TotalUnclaimedFees + v4FeeSummary.totalFeesUSD
  const needsV4Prices =
    !v4FeeSummary.hasIncompleteFees && v4FeeSummary.totalFeesUSD === null
  const feesLoading =
    isV4Loading ||
    (needsV4Prices && isPricesLoading) ||
    (isAll ? isV3Loading : isAllV3PositionsLoading)
  const feesError =
    isV4Error ||
    (needsV4Prices && isPricesError) ||
    (isAll ? isV3Error : isAllV3PositionsError)

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
      <div className="col-span-1">
        <Card variant="outline">
          <CardContent className="pt-5">
            <DataItem
              label={isAll ? 'Total position value' : 'Position Value'}
              value={totalPosValue === null ? '—' : formatUSD(totalPosValue)}
              isLoading={!isMounted || positionLoading}
              isError={positionError}
              subLabel={chainName}
            />
          </CardContent>
        </Card>
      </div>
      <div className="col-span-1">
        <Card variant="outline">
          <CardContent className="pt-5">
            <DataItem
              label={
                <div className="relative">
                  <div className="pr-36">Total unclaimed rewards</div>
                  <div className="absolute top-0 right-0 z-[1]">
                    <ClaimableRewardsDialog
                      rewards={rewards}
                      isLoading={isRewardsPending}
                      isError={isRewardsError}
                    />
                  </div>
                </div>
              }
              value={formatUSD(totalUnclaimedRewards)}
              isLoading={isRewardsPending}
              isError={isRewardsError}
              subLabel={isAll ? 'Across networks' : 'Rewards earned'}
            />
          </CardContent>
        </Card>
      </div>
      <div className="col-span-1 sm:col-span-2 lg:col-span-1">
        <Card variant="outline">
          <CardContent className="pt-5">
            <DataItem
              label={
                <div className="relative">
                  <div>Total unclaimed fees</div>
                  <div className="absolute top-0 right-0 z-[1]">
                    <ClaimableFeesDialog
                      v3={
                        isAll
                          ? {
                              positions: v3Positions,
                              getPrice: prices?.get,
                              isLoading: isV3Loading,
                              isError: isV3Error,
                            }
                          : undefined
                      }
                      v4={
                        v4ChainId
                          ? {
                              summary: v4FeeSummary,
                              isLoading: isV4Loading,
                              isError: isV4Error,
                            }
                          : undefined
                      }
                    />
                  </div>
                </div>
              }
              value={
                totalUnclaimedFees === null
                  ? '—'
                  : formatUSD(totalUnclaimedFees)
              }
              isLoading={!isMounted || feesLoading}
              isError={feesError}
              subLabel={
                v4FeeSummary.hasIncompleteFees
                  ? 'Fee data incomplete'
                  : isAll || tab === 'v4'
                    ? chainName
                    : 'Fees earned'
              }
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
