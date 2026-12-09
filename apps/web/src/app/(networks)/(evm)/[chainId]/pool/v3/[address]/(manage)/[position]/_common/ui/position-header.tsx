'use client'
import type { RawV3Pool } from '@sushiswap/graph-client/data-api'

import { Button, Currency, classNames, LinkExternal } from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { type FC, useState } from 'react'
import { BackButton } from 'src/app/(networks)/_ui/back-button'
import { ProtocolBadge } from 'src/app/(networks)/(evm)/[chainId]/_ui/protocol-badge'
import { useConcentratedPositionInfo } from 'src/lib/wagmi/hooks/positions/hooks/use-concentrated-position-info'
import { useConcentratedLiquidityPositionsFromTokenId } from 'src/lib/wagmi/hooks/positions/hooks/use-concentrated-positions-from-token-id'
import { useTokenWithCache } from 'src/lib/wagmi/hooks/tokens/use-token-with-cache'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { formatPercent } from 'sushi'
import {
  type EvmAddress,
  EvmChainId,
  EvmToken,
  getEvmChainById,
  unwrapEvmToken,
} from 'sushi/evm'
import { useConcentratedDerivedMintInfo } from '~evm/[chainId]/_ui/concentrated-liquidity-provider'
import { PositionLiquidityDialog } from '~evm/[chainId]/pool/_ui/position-liquidity-dialog'
import { ConcentratedLiquidityWidget } from '~evm/[chainId]/pool/v3/_ui/concentrated-liquidity-widget'
import { ConcentratedLiquidityRemoveWidget } from './concentrated-liquidity-remove-widget'

type PoolHeader = {
  backUrl: string | undefined
  poolAddress: EvmAddress
  pool: RawV3Pool
  title: {
    main: string
    sub: string
  }
  tokenId: string
}

export const PositionHeader: FC<PoolHeader> = ({
  backUrl,
  poolAddress,
  pool,
  title,
  tokenId,
}) => {
  const [isAddLiquidityOpen, setIsAddLiquidityOpen] = useState(false)
  const [isRemoveLiquidityOpen, setIsRemoveLiquidityOpen] = useState(false)
  const _token0 =
    pool.chainId === EvmChainId.ARC
      ? new EvmToken(pool.token0)
      : unwrapEvmToken(new EvmToken(pool.token0))
  const _token1 =
    pool.chainId === EvmChainId.ARC
      ? new EvmToken(pool.token1)
      : unwrapEvmToken(new EvmToken(pool.token1))

  const address = useAccount('evm')

  const { data: positionDetails } =
    useConcentratedLiquidityPositionsFromTokenId({
      chainId: pool.chainId,
      tokenId,
    })
  const { data: token0, isLoading: token0Loading } = useTokenWithCache({
    chainId: pool.chainId,
    address: positionDetails?.token0,
  })
  const { data: token1, isLoading: token1Loading } = useTokenWithCache({
    chainId: pool.chainId,
    address: positionDetails?.token1,
  })
  const { data: position } = useConcentratedPositionInfo({
    chainId: pool.chainId,
    token0,
    tokenId,
    token1,
  })

  const { outOfRange } = useConcentratedDerivedMintInfo({
    chainId: pool.chainId,
    account: address,
    token0,
    token1,
    baseToken: token0,
    feeAmount: positionDetails?.fee,
    existingPosition: position ?? undefined,
  })

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackButton
          backUrl={backUrl}
          className="text-sm text-pink hover:underline"
        />
      </div>
      <div className="flex flex-col gap-1 mb-2">
        <h1 className="text-3xl md:text-4xl font-medium">{title.main}</h1>
        <h2 className="md:text-lg text-muted-foreground">{title.sub}</h2>
      </div>

      <div className="flex flex-col gap-4 md:flex-row center md:justify-between md:flex-wrap">
        <div className="flex items-center gap-1 md:gap-2.5 flex-wrap">
          <Currency.IconList iconWidth={36} iconHeight={36}>
            <Currency.Icon currency={_token0} />
            <Currency.Icon currency={_token1} />
          </Currency.IconList>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <LinkExternal
                href={getEvmChainById(pool.chainId).getAccountUrl(poolAddress)}
              >
                <Button
                  asChild
                  variant="link"
                  className={
                    'truncate overflow-x-auto !rounded-none font-semibold !text-2xl !text-primary hover:!text-pink'
                  }
                >
                  <span className="tracking-wide">
                    {_token0.symbol}/{_token1.symbol}
                  </span>
                </Button>
              </LinkExternal>
              <ProtocolBadge protocol={pool.protocol} size="lg" />
              <div className="text-muted-foreground bg-muted text-sm px-2 py-1 font-semibold mt-0.5 whitespace-nowrap rounded-full">
                {formatPercent(pool.swapFee)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <NetworkIcon chainId={pool.chainId} width={16} height={16} />
                <span className="text-sm text-muted-foreground">
                  {getEvmChainById(pool.chainId).name}
                </span>
              </div>
              <div
                className={classNames(
                  outOfRange ? 'bg-yellow/10' : 'bg-green/10',
                  'px-2 py-1 flex items-center gap-1 rounded-full',
                )}
              >
                <div
                  className={classNames(
                    outOfRange ? 'bg-yellow' : 'bg-green',
                    'w-2.5 h-2.5 rounded-full shrink-0',
                  )}
                />
                {outOfRange ? (
                  <span className="text-xs font-medium text-yellow-900 dark:text-yellow">
                    Out of Range
                  </span>
                ) : (
                  <span className="text-xs font-medium text-green">
                    In Range
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-fit">
          <PositionLiquidityDialog
            action="add"
            chainId={pool.chainId}
            includeCustomTokens
            description="Provide liquidity to earn fees & rewards."
            open={isAddLiquidityOpen}
            onOpenChange={setIsAddLiquidityOpen}
          >
            <ConcentratedLiquidityWidget
              withTitleAndDescription={false}
              chainId={pool.chainId}
              account={address}
              token0={unwrapEvmToken(_token0)}
              token1={unwrapEvmToken(_token1)}
              feeAmount={positionDetails?.fee}
              tokensLoading={token0Loading || token1Loading}
              existingPosition={position ?? undefined}
              tokenId={tokenId}
              onPositionIncreased={() => setIsAddLiquidityOpen(false)}
            />
          </PositionLiquidityDialog>
          <PositionLiquidityDialog
            action="remove"
            chainId={pool.chainId}
            open={isRemoveLiquidityOpen}
            onOpenChange={setIsRemoveLiquidityOpen}
          >
            <ConcentratedLiquidityRemoveWidget
              token0={_token0}
              token1={_token1}
              account={address}
              chainId={pool.chainId}
              position={position ?? undefined}
              positionDetails={positionDetails}
              onPositionDecreased={() => setIsRemoveLiquidityOpen(false)}
            />
          </PositionLiquidityDialog>
        </div>
      </div>
    </div>
  )
}
