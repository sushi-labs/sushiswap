'use client'

import type {
  RawV4Pool,
  SushiSwapV4ChainId,
} from '@sushiswap/graph-client/data-api'
import { Button, DialogTrigger, LinkInternal, Message } from '@sushiswap/ui'
import { type ReactElement, useMemo, useState } from 'react'
import { getPoolHref } from 'src/lib/pool/pool-href'
import {
  useV4PoolById,
  useV4PositionDetails,
  useV4PositionFees,
} from 'src/lib/pool/v4'
import { SushiSwapV4Position } from 'src/lib/pool/v4/sdk'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { Amount } from 'sushi'
import { type Hex, isAddressEqual } from 'viem'
import { ConcentratedLiquidityProvider } from '~evm/[chainId]/_ui/concentrated-liquidity-provider'
import {
  PositionClaimCard,
  usePositionFeeValues,
} from '~evm/[chainId]/pool/_ui/position-claim-card'
import { PositionLiquidityDialog } from '~evm/[chainId]/pool/_ui/position-liquidity-dialog'
import { PositionManagementCards } from '~evm/[chainId]/pool/_ui/position-management-cards'
import { PositionPriceChart } from '~evm/[chainId]/pool/_ui/position-price-chart'
import { PositionPriceHeading } from '~evm/[chainId]/pool/_ui/position-price-heading'
import { PositionPriceRangeDetails } from '~evm/[chainId]/pool/_ui/position-price-range-details'
import { V4ClaimFeesDialog } from '~evm/[chainId]/pool/_ui/v4-claim-fees-dialog'
import { useV4DerivedMintInfo } from '../../../../_ui/use-v4-derived-mint-info'
import { V4LiquidityWidget } from '../../../../_ui/v4-liquidity-widget'
import { getV4PositionRange } from '../../v4-position-range'
import { V4RemoveLiquidityWidget } from './v4-remove-liquidity-widget'

function V4IncreaseLiquidity({
  chainId,
  tokenId,
  position,
  isPoolUnavailable,
  successLink,
}: {
  chainId: SushiSwapV4ChainId
  tokenId: bigint
  position: SushiSwapV4Position
  isPoolUnavailable: boolean
  successLink: string
}): ReactElement {
  const { currency0, currency1 } = position.pool
  const derived = useV4DerivedMintInfo({
    currencyA: currency0,
    currencyB: currency1,
    pool: isPoolUnavailable ? undefined : position.pool,
    isPoolLoading: false,
    existingPosition: position,
  })

  return (
    <>
      {isPoolUnavailable && (
        <Message size="sm" variant="warning">
          Pool state is unavailable. Refresh to try again.
        </Message>
      )}
      <V4LiquidityWidget
        chainId={chainId}
        currencyA={currency0}
        currencyB={currency1}
        derived={derived}
        tokenId={tokenId}
        successLink={successLink}
        withTitleAndDescription={false}
      />
    </>
  )
}

interface V4PositionViewProps {
  rawPool: RawV4Pool
  poolId: Hex
  tokenId: bigint
}

export function V4PositionView({
  rawPool,
  poolId,
  tokenId,
}: V4PositionViewProps): ReactElement {
  const { chainId } = rawPool
  const address = useAccount('evm')
  const [invert, setInvert] = useState(false)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [removePending, setRemovePending] = useState(false)
  const [claimPending, setClaimPending] = useState(false)
  const detailsQuery = useV4PositionDetails({ chainId, tokenId })
  const { data: details } = detailsQuery
  const {
    data: pool,
    isLoading: isPoolLoading,
    error: poolError,
  } = useV4PoolById({ chainId, poolId, rawPool })

  const belongsToPool = details?.poolId.toLowerCase() === poolId.toLowerCase()
  const position = useMemo(() => {
    if (
      !details ||
      !belongsToPool ||
      !pool ||
      pool.poolId.toLowerCase() !== poolId.toLowerCase()
    )
      return undefined
    return new SushiSwapV4Position({
      pool,
      tickLower: details.tickLower,
      tickUpper: details.tickUpper,
      liquidity: details.liquidity,
    })
  }, [details, belongsToPool, pool, poolId])
  const {
    data: fees,
    isLoading: isFeesLoading,
    isError: isFeesError,
  } = useV4PositionFees({
    chainId,
    details: belongsToPool ? details : undefined,
  })
  const feeAmounts = useMemo(
    () =>
      pool && fees
        ? [
            new Amount(pool.currency0, fees.amount0),
            new Amount(pool.currency1, fees.amount1),
          ]
        : [],
    [pool, fees],
  )
  const { totalUsd: totalFeesUsd, isLoading: isFeeValueLoading } =
    usePositionFeeValues(feeAmounts[0], feeAmounts[1])

  if (details && !belongsToPool) {
    return (
      <Message variant="destructive">
        This position belongs to a different pool.
      </Message>
    )
  }
  if (detailsQuery.isError || (poolError && !pool)) {
    return (
      <Message variant="destructive">
        Couldn’t load this position.{' '}
        <LinkInternal href={`${getPoolHref(rawPool)}/positions`}>
          View your positions
        </LinkInternal>
      </Message>
    )
  }

  const isLoading = isPoolLoading || detailsQuery.isLoading
  const isPoolUnavailable = Boolean(poolError)
  const closed = details === null || details?.liquidity === 0n
  const isOwner = Boolean(
    address && details && isAddressEqual(address, details.owner),
  )
  const canClaim =
    isOwner &&
    !isLoading &&
    !isFeesLoading &&
    !isFeesError &&
    !removePending &&
    !claimPending &&
    feeAmounts.some(({ amount }) => amount > 0n)
  const price =
    position &&
    getV4PositionRange(
      position.pool,
      position.tickLower,
      position.tickUpper,
      invert,
    )
  const poolHref = getPoolHref(rawPool)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium md:text-4xl">Manage Position</h1>
          <LinkInternal
            href={`${poolHref}/positions`}
            className="text-sm text-muted-foreground hover:text-pink"
          >
            Position #{tokenId.toString()}
          </LinkInternal>
        </div>
        {position && details && (!address || isOwner) && (
          <div className="flex w-full items-center gap-2 md:w-fit">
            <PositionLiquidityDialog
              action="add"
              chainId={chainId}
              disabled={isPoolUnavailable || removePending || claimPending}
            >
              <ConcentratedLiquidityProvider>
                <V4IncreaseLiquidity
                  chainId={chainId}
                  tokenId={tokenId}
                  position={position}
                  isPoolUnavailable={isPoolUnavailable}
                  successLink={`${poolHref}/positions`}
                />
              </ConcentratedLiquidityProvider>
            </PositionLiquidityDialog>
            <PositionLiquidityDialog
              action="remove"
              chainId={chainId}
              disabled={
                isPoolUnavailable || closed || removePending || claimPending
              }
              open={removeOpen}
              onOpenChange={(open) => {
                if (!removePending) setRemoveOpen(open)
              }}
            >
              <V4RemoveLiquidityWidget
                chainId={chainId}
                tokenId={tokenId}
                owner={details.owner}
                position={position}
                isPoolUnavailable={isPoolUnavailable}
                onRemoved={() => setRemoveOpen(false)}
                onPendingChange={setRemovePending}
              />
            </PositionLiquidityDialog>
          </div>
        )}
      </div>
      {isPoolUnavailable && (
        <Message size="sm" variant="warning">
          Pool state is unavailable. Your last loaded position is shown.
        </Message>
      )}
      {details === null && (
        <Message variant="muted">This position no longer exists.</Message>
      )}
      {address && details && !isOwner && (
        <Message variant="muted">
          Connect the wallet that owns this position to manage it.
        </Message>
      )}
      <PositionManagementCards
        priceChart={
          <PositionPriceChart
            source={{ protocol: 'v4', chainId, address: poolId }}
            supportsPriceHistory
            liquidity={closed ? 0n : details?.liquidity}
            isPositionLoading={isLoading}
            baseSymbol={price?.baseSymbol}
            quoteSymbol={price?.quoteSymbol}
            inverted={invert}
            currentPrice={price?.currentPrice}
            priceLower={price?.lower.value}
            priceUpper={price?.upper.value}
            heading={
              <PositionPriceHeading
                baseSymbol={price?.baseSymbol}
                quoteSymbol={price?.quoteSymbol}
                currentPrice={price?.currentPrice}
                isLoading={isLoading}
                onInvert={() => setInvert((previous) => !previous)}
              />
            }
          />
        }
        priceRange={
          <PositionPriceRangeDetails
            {...price}
            isClosed={closed}
            isLoading={isLoading}
          />
        }
        amount0={position?.amount0}
        amount1={position?.amount1}
        isLoading={isLoading}
        unwrap={false}
      >
        <PositionClaimCard
          kind="Fees"
          totalUsd={totalFeesUsd}
          isLoading={isLoading || isFeesLoading || isFeeValueLoading}
          action={
            <V4ClaimFeesDialog
              chainId={chainId}
              owner={details?.owner}
              positions={details && belongsToPool ? [details] : []}
              amounts={feeAmounts}
              onPendingChange={setClaimPending}
            >
              <DialogTrigger asChild>
                <Button fullWidth disabled={!canClaim}>
                  Claim Fees
                </Button>
              </DialogTrigger>
            </V4ClaimFeesDialog>
          }
        />
      </PositionManagementCards>
    </div>
  )
}
