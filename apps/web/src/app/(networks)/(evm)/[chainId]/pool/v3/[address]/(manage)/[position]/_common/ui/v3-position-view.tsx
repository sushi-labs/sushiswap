'use client'

import { ArrowsRightLeftIcon } from '@heroicons/react/24/outline'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormattedNumber,
  LinkInternal,
  Separator,
  SkeletonText,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@sushiswap/ui'
import { type FC, useMemo, useState } from 'react'
import { LiquidityAllocationCard } from 'src/lib/components/liquidity-allocation-card'
import { Bound } from 'src/lib/constants'
import {
  formatTickPrice,
  getPriceOrderingFromPositionForUI,
} from 'src/lib/functions'
import { useKatanaRewardCampaigns } from 'src/lib/hooks/react-query/rewards/use-katana-reward-campaigns'
import { useRewardCampaigns } from 'src/lib/hooks/react-query/rewards/use-reward-campaigns'
import { usePriceInverter } from 'src/lib/hooks/use-price-inverter'
import { useIsTickAtLimit } from 'src/lib/pool/v3/use-is-tick-at-limit'
import { useConcentratedPositionInfo } from 'src/lib/wagmi/hooks/positions/hooks/use-concentrated-position-info'
import { useConcentratedLiquidityPositionsFromTokenId } from 'src/lib/wagmi/hooks/positions/hooks/use-concentrated-positions-from-token-id'
import { useTokenWithCache } from 'src/lib/wagmi/hooks/tokens/use-token-with-cache'
import { formatPercent, type Price } from 'sushi'
import {
  type EvmAddress,
  EvmChainId,
  type EvmToken,
  getEvmChainById,
  isMerklChainId,
  type SushiSwapV3ChainId,
  unwrapEvmToken,
} from 'sushi/evm'
import { useConnection } from 'wagmi'
import {
  ConcentratedLiquidityProvider,
  useConcentratedDerivedMintInfo,
} from '~evm/[chainId]/_ui/concentrated-liquidity-provider'
import { getPositionPriceRange } from '~evm/[chainId]/pool/_ui/position-price-range-track'
import { DistributionDataTable } from '../../../../_ui/distribution-data-table'
import { KatanaStakingMessage } from '../../../../_ui/katana-staking-message'
import { PositionFeesCard, PositionRewardsCard } from './position-claim-cards'
import { V3PositionPriceChart } from './v3-position-price-chart'
import { V3PositionPriceRange } from './v3-position-price-range'

function getPositionPriceBound(
  { price, atLimit, direction }: Parameters<typeof formatTickPrice>[0],
  current: Price<EvmToken, EvmToken> | undefined,
): {
  value?: number
  displayValue?: string
  relativeChange?: string
} {
  const displayValue = formatTickPrice({ price, atLimit, direction })
  if (atLimit[direction]) {
    return {
      value: direction === Bound.LOWER ? 0 : Number.POSITIVE_INFINITY,
      displayValue,
    }
  }

  return {
    value: price?.toNumber(),
    displayValue,
    relativeChange:
      price && current?.gt(0)
        ? formatPercent(price.sub(current).div(current).toSignificant(4))
        : undefined,
  }
}

const Component: FC<{
  chainId: SushiSwapV3ChainId
  address: EvmAddress
  position: string
}> = ({ chainId, address: poolAddress, position: tokenId }) => {
  const { address } = useConnection()
  const [invert, setInvert] = useState(false)

  const {
    data: positionDetails,
    isLoading: isPositionDetailsLoading,
    isPlaceholderData: isPreviousPosition,
    refetch: refetchPositionDetails,
  } = useConcentratedLiquidityPositionsFromTokenId({
    chainId,
    tokenId,
  })

  const { data: token0, isLoading: token0Loading } = useTokenWithCache({
    chainId,
    address: positionDetails?.token0,
  })
  const { data: token1, isLoading: token1Loading } = useTokenWithCache({
    chainId,
    address: positionDetails?.token1,
  })

  const { data: position, isInitialLoading: isPositionLoading } =
    useConcentratedPositionInfo({
      chainId,
      token0,
      tokenId,
      token1,
    })

  const pricesFromPosition = position
    ? getPriceOrderingFromPositionForUI(position)
    : undefined

  const { pool } = useConcentratedDerivedMintInfo({
    chainId,
    account: address,
    token0,
    token1,
    baseToken: token0,
    feeAmount: positionDetails?.fee,
    existingPosition: position ?? undefined,
  })

  const [_token0, _token1] = useMemo(
    () => [
      token0 ? unwrapEvmToken(token0) : undefined,
      token1 ? unwrapEvmToken(token1) : undefined,
    ],
    [token0, token1],
  )

  const { priceLower, priceUpper, base } = usePriceInverter({
    priceLower: pricesFromPosition?.priceLower,
    priceUpper: pricesFromPosition?.priceUpper,
    quote: pricesFromPosition?.quote,
    base: pricesFromPosition?.base,
    invert,
  })

  const tickAtLimit = useIsTickAtLimit(
    positionDetails?.fee,
    positionDetails?.tickLower,
    positionDetails?.tickUpper,
  )
  const isFullRange = tickAtLimit[Bound.LOWER] && tickAtLimit[Bound.UPPER]

  const inverted = Boolean(token1 && base?.isSame(token1))
  const baseSymbol = (inverted ? _token1 : _token0)?.symbol
  const quoteSymbol = (inverted ? _token0 : _token1)?.symbol
  const currentPrice = inverted ? pool?.token1Price : pool?.token0Price
  const displayTickAtLimit = inverted
    ? {
        [Bound.LOWER]: tickAtLimit[Bound.UPPER],
        [Bound.UPPER]: tickAtLimit[Bound.LOWER],
      }
    : tickAtLimit
  const displayedLiquidity = isPreviousPosition
    ? undefined
    : positionDetails?.liquidity
  const range =
    !isPreviousPosition && pool && positionDetails
      ? getPositionPriceRange({
          tickCurrent: pool.tickCurrent,
          tickLower: positionDetails.tickLower,
          tickUpper: positionDetails.tickUpper,
          inverted,
          isFullRange,
        })
      : undefined

  const lower = getPositionPriceBound(
    {
      price: priceLower,
      atLimit: displayTickAtLimit,
      direction: Bound.LOWER,
    },
    currentPrice,
  )
  const upper = getPositionPriceBound(
    {
      price: priceUpper,
      atLimit: displayTickAtLimit,
      direction: Bound.UPPER,
    },
    currentPrice,
  )
  const currentPriceValue = currentPrice?.toNumber()

  const { data: campaignsData, isLoading: isCampaignsLoading } =
    useRewardCampaigns({
      pool: poolAddress,
      chainId,
      enabled: isMerklChainId(chainId),
    })
  const {
    data: katanaRewardCampaigns,
    isLoading: isKatanaRewardCampaignsLoading,
  } = useKatanaRewardCampaigns({
    pool: poolAddress,
    chainId,
    enabled: chainId === EvmChainId.KATANA,
  })

  const mergedCampaignsData = useMemo(() => {
    return [...(campaignsData ?? []), ...(katanaRewardCampaigns ?? [])]
  }, [campaignsData, katanaRewardCampaigns])

  const [activeCampaigns, inactiveCampaigns] = useMemo(() => {
    const activeCampaigns: typeof mergedCampaignsData = []
    const inactiveCampaigns: typeof mergedCampaignsData = []

    mergedCampaignsData?.forEach((campaign) => {
      if (campaign.isLive) activeCampaigns.push(campaign)
      else inactiveCampaigns.push(campaign)
    })

    return [activeCampaigns, inactiveCampaigns]
  }, [mergedCampaignsData])

  const isRewardsDistributionLoading =
    isCampaignsLoading ||
    (chainId === EvmChainId.KATANA && isKatanaRewardCampaignsLoading)

  const isLoading =
    isPositionDetailsLoading ||
    token0Loading ||
    token1Loading ||
    isPositionLoading

  return (
    <div>
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6">
          <Card
            variant="outline"
            className="min-w-0 self-start [container-type:inline-size]"
          >
            <CardContent className="!gap-4 !p-4 sm:!gap-5 sm:!p-6">
              <V3PositionPriceChart
                heading={
                  <div className="flex min-w-0 flex-col items-start gap-1">
                    <h2 className="text-sm text-muted-foreground">
                      Current price
                    </h2>
                    {!isPreviousPosition &&
                    currentPrice &&
                    baseSymbol &&
                    quoteSymbol ? (
                      <Button
                        type="button"
                        variant="blank"
                        size={null}
                        title="Invert price"
                        className="group max-w-full !whitespace-normal rounded text-left !text-xl !font-semibold tracking-tight sm:!text-2xl"
                        onClick={() => setInvert((previous) => !previous)}
                      >
                        <span className="min-w-0 break-words">
                          1 {baseSymbol} ={' '}
                          <FormattedNumber
                            number={currentPrice.toSignificant(6)}
                          />{' '}
                          {quoteSymbol}
                        </span>
                        <ArrowsRightLeftIcon
                          aria-hidden="true"
                          className="size-4 shrink-0 text-muted-foreground group-hover:text-pink"
                        />
                      </Button>
                    ) : isLoading || isPreviousPosition ? (
                      <SkeletonText
                        fontSize="2xl"
                        className="w-48 max-w-full"
                      />
                    ) : (
                      <span className="text-2xl text-muted-foreground">—</span>
                    )}
                  </div>
                }
                chainId={chainId}
                address={positionDetails?.address ?? poolAddress}
                liquidity={displayedLiquidity}
                isPositionLoading={
                  isPositionDetailsLoading || isPreviousPosition
                }
                inverted={inverted}
                baseSymbol={baseSymbol}
                quoteSymbol={quoteSymbol}
                currentPrice={currentPriceValue}
                priceLower={lower.value}
                priceUpper={upper.value}
              />
              <Separator />
              <V3PositionPriceRange
                baseSymbol={baseSymbol}
                quoteSymbol={quoteSymbol}
                currentPrice={
                  isPreviousPosition ? undefined : currentPriceValue
                }
                lower={isPreviousPosition ? undefined : lower}
                upper={isPreviousPosition ? undefined : upper}
                range={range}
                isClosed={displayedLiquidity === 0n}
                isLoading={isLoading || isPreviousPosition}
              />
            </CardContent>
          </Card>
          <div className="flex min-w-0 flex-col gap-6">
            <LiquidityAllocationCard
              title="Position Value"
              amount0={position?.amount0}
              amount1={position?.amount1}
              isLoading={isLoading}
            />
            <PositionFeesCard
              chainId={chainId}
              address={address}
              position={position ?? undefined}
              positionDetails={positionDetails}
              token0={token0}
              token1={token1}
              isLoading={isLoading}
              onFeesClaimed={() => void refetchPositionDetails()}
            />
            {isMerklChainId(chainId) && (
              <PositionRewardsCard chainId={chainId} tokenId={tokenId} />
            )}
          </div>
        </div>
        {isMerklChainId(chainId) ? (
          <>
            <div className="py-4">
              <Separator />
            </div>
            <KatanaStakingMessage pool={poolAddress} chainId={chainId} />
            <Card className="!bg-transparent !border-transparent">
              <CardHeader className="!px-0 !py-2">
                <CardTitle>Reward distributions</CardTitle>
                <CardDescription>
                  Anyone can add distributions to this pool.{' '}
                  {_token0 && _token1 ? (
                    <LinkInternal
                      href={`/${
                        getEvmChainById(chainId).key
                      }/pool/incentivize?fromCurrency=${
                        _token0.type === 'native' ? 'NATIVE' : _token0.address
                      }&toCurrency=${
                        _token1.type === 'native' ? 'NATIVE' : _token1.address
                      }&feeAmount=${positionDetails?.fee}`}
                    >
                      <Button asChild variant="link">
                        Want to add one?
                      </Button>
                    </LinkInternal>
                  ) : null}
                </CardDescription>
              </CardHeader>
              <Tabs className="w-full" defaultValue="active">
                <CardContent>
                  <TabsList className="!flex">
                    <TabsTrigger value="active" className="flex-1">
                      Active
                    </TabsTrigger>
                    <TabsTrigger value="inactive" className="flex-1">
                      Upcoming & Expired
                    </TabsTrigger>
                  </TabsList>
                </CardContent>
                <TabsContent value="active">
                  <DistributionDataTable
                    chainId={chainId}
                    isLoading={isRewardsDistributionLoading}
                    data={activeCampaigns}
                  />
                </TabsContent>
                <TabsContent value="inactive">
                  <DistributionDataTable
                    chainId={chainId}
                    isLoading={isRewardsDistributionLoading}
                    data={inactiveCampaigns}
                  />
                </TabsContent>
              </Tabs>
            </Card>
          </>
        ) : null}
      </div>
    </div>
  )
}

export const V3PositionView = ({
  chainId,
  address,
  position,
}: {
  chainId: SushiSwapV3ChainId
  address: EvmAddress
  position: string
}) => {
  return (
    <ConcentratedLiquidityProvider>
      <Component chainId={chainId} address={address} position={position} />
    </ConcentratedLiquidityProvider>
  )
}
