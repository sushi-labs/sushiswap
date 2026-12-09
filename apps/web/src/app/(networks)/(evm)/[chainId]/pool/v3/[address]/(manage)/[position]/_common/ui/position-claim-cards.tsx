'use client'

import {
  Button,
  CardContent,
  CardCurrencyAmountItem,
  CardFooter,
  CardGroup,
  CardItem,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@sushiswap/ui'
import {
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  useMemo,
  useState,
} from 'react'
import { useClaimableRewards } from 'src/lib/hooks/react-query/rewards/use-claimable-rewards'
import { useConcentratedPositionOwner } from 'src/lib/wagmi/hooks/positions/hooks/use-concentrated-position-owner'
import { Checker } from 'src/lib/wagmi/systems/checker'
import { Amount } from 'sushi'
import {
  getEvmChainById,
  type MerklChainId,
  type SushiSwapV3ChainId,
} from 'sushi/evm'
import { ClaimRewardsButton } from '~evm/_common/ui/claim-rewards/claim-rewards-button'
import {
  PositionClaimCard,
  usePositionFeeValues,
} from '~evm/[chainId]/pool/_ui/position-claim-card'
import { ConcentratedLiquidityCollectWidget } from './concentrated-liquidity-collect-widget'

interface PositionClaimCardProps {
  kind: 'Fees' | 'Rewards'
  totalUsd: number | undefined
  isLoading: boolean
  description: string
  children(close: () => void): ReactNode
}

function PositionClaimCardDialog({
  kind,
  totalUsd,
  isLoading,
  description,
  children,
}: PositionClaimCardProps): ReactElement {
  const [open, setOpen] = useState(false)
  const action = `Claim ${kind}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <PositionClaimCard
        kind={kind}
        totalUsd={totalUsd}
        isLoading={isLoading}
        action={
          <DialogTrigger asChild>
            <Button fullWidth>{action}</Button>
          </DialogTrigger>
        }
      />
      <DialogContent className="max-h-[85dvh] overflow-y-auto !p-0">
        <DialogHeader className="px-6 pt-6 pr-14">
          <DialogTitle>{action}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  )
}

type PositionFeesCardProps = Omit<
  ComponentProps<typeof ConcentratedLiquidityCollectWidget>,
  'amounts' | 'fiatValuesAmounts'
>

export function PositionFeesCard({
  onFeesClaimed,
  ...widgetProps
}: PositionFeesCardProps): ReactElement {
  const { positionDetails, token0, token1, isLoading } = widgetProps
  const fees = positionDetails?.fees
  const amounts = useMemo(() => {
    if (!token0 || !token1 || fees?.[0] === undefined || fees[1] === undefined)
      return [undefined, undefined]
    return [new Amount(token0, fees[0]), new Amount(token1, fees[1])]
  }, [token0, token1, fees])
  const {
    totalUsd,
    fiatValuesAmounts,
    isLoading: areFeesLoading,
  } = usePositionFeeValues(amounts[0], amounts[1])

  return (
    <PositionClaimCardDialog
      kind="Fees"
      totalUsd={totalUsd}
      isLoading={isLoading || areFeesLoading}
      description="Collect the trading fees earned by this position."
    >
      {(close) => (
        <ConcentratedLiquidityCollectWidget
          {...widgetProps}
          amounts={amounts}
          fiatValuesAmounts={fiatValuesAmounts}
          onFeesClaimed={() => {
            close()
            onFeesClaimed?.()
          }}
        />
      )}
    </PositionClaimCardDialog>
  )
}

export function PositionRewardsCard({
  chainId,
  tokenId,
}: {
  chainId: MerklChainId & SushiSwapV3ChainId
  tokenId: string
}): ReactElement {
  const { data: owner, isLoading: isOwnerLoading } =
    useConcentratedPositionOwner({ chainId, tokenId })
  const { data, isLoading: isRewardsLoading } = useClaimableRewards({
    chainIds: [chainId],
    account: owner,
  })
  const rewards = data?.[chainId]
  const isLoading = isOwnerLoading || isRewardsLoading

  return (
    <PositionClaimCardDialog
      kind="Rewards"
      totalUsd={data ? (rewards?.totalRewardsUSD ?? 0) : undefined}
      isLoading={isLoading}
      description={`Claim the position owner's rewards across all positions on ${getEvmChainById(chainId).name}.`}
    >
      {(close) => (
        <>
          <CardContent>
            <CardGroup>
              {isLoading ? (
                <CardItem skeleton />
              ) : rewards ? (
                Object.values(rewards.rewardAmounts).map((amount) => (
                  <CardCurrencyAmountItem
                    key={amount.currency.id}
                    amount={amount}
                  />
                ))
              ) : (
                <CardItem
                  title={data ? 'No rewards found' : 'Rewards unavailable'}
                />
              )}
            </CardGroup>
          </CardContent>
          <CardFooter>
            {rewards ? (
              <Checker.Connect fullWidth namespace="evm">
                <Checker.Network fullWidth chainId={chainId}>
                  <ClaimRewardsButton
                    rewards={rewards}
                    onRewardsClaimed={close}
                  />
                </Checker.Network>
              </Checker.Connect>
            ) : (
              <Button fullWidth disabled loading={isLoading}>
                Claim
              </Button>
            )}
          </CardFooter>
        </>
      )}
    </PositionClaimCardDialog>
  )
}
