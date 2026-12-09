'use client'
import {
  isSushiSwapV4ChainId,
  type PoolChainId,
} from '@sushiswap/graph-client/data-api'
import { useIsMounted } from '@sushiswap/hooks'
import { Card, CardContent } from '@sushiswap/ui'
import { useMemo } from 'react'
import { DataItem } from 'src/app/(networks)/(evm)/_common/ui/data-item'
import { useSushiV2UserPositions } from 'src/lib/hooks'
import { useClaimableRewards } from 'src/lib/hooks/react-query/rewards/use-claimable-rewards'
import { filterV4Positions, useV4Positions } from 'src/lib/pool/v4'
import { useConcentratedLiquidityPositions } from 'src/lib/wagmi/hooks/positions/hooks/use-concentrated-liquidity-positions'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { formatUSD, getChainById } from 'sushi'
import {
  isEvmTestnetChainId,
  isSushiSwapV2ChainId,
  isSushiSwapV3ChainId,
  SushiSwapV3ChainIds,
} from 'sushi/evm'
import { useConnection } from 'wagmi'
import { usePrices } from '~evm/_common/ui/price-provider/price-provider/use-prices'
import { ClaimableFeesDialog } from './claim-fees/claimable-fees-dialog'
import { getV4FeeSummary } from './claim-fees/claimable-v4-fees'
import { ClaimableRewardsDialog } from './claim-rewards/claimable-rewards-dialog'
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
  const address = useAccount('evm')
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
  const v4ChainId =
    tab === 'v4' && isSushiSwapV4ChainId(chainId) ? chainId : undefined
  const {
    data: v3Positions,
    isInitialLoading: isV3PositionsLoading,
    isError: isV3PositionsError,
  } = useConcentratedLiquidityPositions({
    account: address,
    chainIds: tab === 'v3' && isSushiSwapV3ChainId(chainId) ? [chainId] : [],
  })
  const {
    data: allV3Positions,
    isInitialLoading: isAllV3PositionsLoading,
    isError: isAllV3PositionsError,
  } = useConcentratedLiquidityPositions({
    account: address,
    chainIds: tab === 'v4' ? [] : CLAIM_SUPPORTED_CHAIN_IDS,
  })
  const {
    data: v2Positions,
    isLoading: isV2PositionsLoading,
    isError: isV2PositionsError,
  } = useSushiV2UserPositions({
    user: address,
    chainId:
      tab === 'v2' && isSushiSwapV2ChainId(chainId) ? chainId : undefined,
  })
  const {
    data: v4Positions,
    isLoading: isV4PositionsLoading,
    isError: isV4PositionsError,
  } = useV4Positions({ chainId: v4ChainId, account: address })
  const {
    data: v4Prices,
    isLoading: isV4PricesLoading,
    isError: isV4PricesError,
  } = usePrices({ chainId: address ? v4ChainId : undefined })

  const totalPosValue = useMemo(() => {
    switch (tab) {
      case 'v2':
        return v2Positions?.reduce((acc, pos) => acc + pos.value, 0) ?? 0
      case 'v3':
        return (
          v3Positions
            ?.filter((pos) => !hideClosedPositions || pos.liquidity !== 0n)
            .reduce((acc, pos) => acc + pos.position.positionUSD, 0) ?? 0
        )
      case 'v4':
        return sumPositionValues(
          filterV4Positions(v4Positions ?? [], { hideClosedPositions }).map(
            (pos) => (pos.liquidity === 0n ? 0 : pos.amountUSD),
          ),
        )
    }
  }, [tab, v2Positions, v3Positions, v4Positions, hideClosedPositions])

  const positionLoading = {
    v2: isV2PositionsLoading,
    v3: isV3PositionsLoading,
    v4: isV4PositionsLoading,
  }[tab]
  const positionError = {
    v2: isV2PositionsError,
    v3: isV3PositionsError,
    v4: isV4PositionsError,
  }[tab]

  const v4FeeSummary = useMemo(
    () =>
      getV4FeeSummary({
        chainId: v4ChainId,
        owner: address,
        positions: v4Positions,
        getPrice: v4Prices?.get,
      }),
    [v4ChainId, address, v4Positions, v4Prices],
  )
  const v3TotalUnclaimedFees = useMemo(
    () =>
      allV3Positions?.reduce(
        (acc, pos) => acc + pos.position.unclaimedUSD,
        0,
      ) ?? 0,
    [allV3Positions],
  )
  const totalUnclaimedFees =
    tab === 'v4' ? v4FeeSummary.totalFeesUSD : v3TotalUnclaimedFees
  const needsV4Prices =
    !v4FeeSummary.hasIncompleteFees && v4FeeSummary.totalFeesUSD === null
  const feesLoading =
    tab === 'v4'
      ? isV4PositionsLoading || (needsV4Prices && isV4PricesLoading)
      : isAllV3PositionsLoading
  const feesError =
    tab === 'v4'
      ? isV4PositionsError || (needsV4Prices && isV4PricesError)
      : isAllV3PositionsError

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
      <div className="col-span-1">
        <Card variant="outline">
          <CardContent className="pt-5">
            <DataItem
              label="Position Value"
              value={totalPosValue === null ? '—' : formatUSD(totalPosValue)}
              isLoading={!isMounted || positionLoading}
              isError={positionError}
              subLabel={getChainById(chainId).name}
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
              subLabel="Rewards earned"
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
                      v4={
                        v4ChainId
                          ? {
                              summary: v4FeeSummary,
                              isLoading: isV4PositionsLoading,
                              isError: isV4PositionsError,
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
                tab === 'v4'
                  ? v4FeeSummary.hasIncompleteFees
                    ? 'Fee data incomplete'
                    : getChainById(chainId).name
                  : 'Fees earned'
              }
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
