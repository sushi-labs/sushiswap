'use client'

import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid'
import {
  hydratePoolCurrency,
  type RawV2Pool,
  type RawV3Pool,
  type RawV4Pool,
} from '@sushiswap/graph-client/data-api'
import { Button, Currency, LinkExternal, LinkInternal } from '@sushiswap/ui'
import type { FC } from 'react'
import { BackButton } from 'src/app/(networks)/_ui/back-button'
import { getPoolHref } from 'src/lib/pool/pool-href'
import { formatPercent, shortenAddress } from 'sushi'
import {
  EvmChainId,
  type EvmCurrency,
  EvmToken,
  getEvmChainById,
  SushiSwapProtocol,
  unwrapEvmToken,
} from 'sushi/evm'
import type { Hex } from 'viem'
import { APRHoverCard } from '~evm/[chainId]/_ui/apr-hover-card'
import { ProtocolBadge } from '../../_ui/protocol-badge'

type PoolHeader = {
  backUrl: string | undefined
  address: Hex
  pool: RawV2Pool | RawV3Pool | RawV4Pool
  apy?: {
    fees: number | undefined
    rewards: number | undefined
    vault?: number
  }
  priceRange?: string
  hasEnabledStrategies?: boolean
  showAddLiquidityButton?: boolean
  title?: {
    main: string
    sub: string
  }
}

function getPoolCurrency(
  token: PoolHeader['pool']['token0'],
  protocol: PoolHeader['pool']['protocol'],
): EvmCurrency {
  if (protocol === SushiSwapProtocol.SUSHISWAP_V4) {
    return hydratePoolCurrency(token)
  }

  const wrapped = new EvmToken(token)
  return token.chainId === EvmChainId.ARC ? wrapped : unwrapEvmToken(wrapped)
}

const addLiquidityPaths = {
  [SushiSwapProtocol.SUSHISWAP_V2]: 'add',
  [SushiSwapProtocol.SUSHISWAP_V3]: 'create',
  [SushiSwapProtocol.SUSHISWAP_V4]: 'create',
} as const

export const PoolHeader: FC<PoolHeader> = ({
  backUrl,
  address,
  pool,
  apy,
  priceRange,
  showAddLiquidityButton = false,
  title,
}) => {
  const token0 = getPoolCurrency(pool.token0, pool.protocol)
  const token1 = getPoolCurrency(pool.token1, pool.protocol)
  const isV4 = pool.protocol === SushiSwapProtocol.SUSHISWAP_V4
  const chain = getEvmChainById(pool.chainId)
  const poolPath = getPoolHref(pool)
  const addLiquidityPage = addLiquidityPaths[pool.protocol]
  const titleClassName =
    'truncate overflow-x-auto font-semibold text-2xl tracking-wide'
  const pair = `${token0.symbol}/${token1.symbol}`

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap justify-between gap-6">
        <BackButton
          backUrl={backUrl}
          className="text-sm text-pink hover:underline"
        />

        {showAddLiquidityButton ? (
          <div className="flex flex-wrap gap-2">
            {pool.protocol !== SushiSwapProtocol.SUSHISWAP_V2 && (
              <LinkInternal href={`${poolPath}/positions`}>
                <Button asChild variant="outline">
                  Manage Positions
                </Button>
              </LinkInternal>
            )}
            <LinkInternal href={`${poolPath}/${addLiquidityPage}`}>
              <Button asChild className="!px-8">
                Add Liquidity
              </Button>
            </LinkInternal>
          </div>
        ) : null}
      </div>
      {title ? (
        <div className="flex flex-col gap-1 mb-2">
          <h1 className="text-3xl md:text-4xl font-medium">{title.main}</h1>
          <h2 className="md:text-lg text-muted-foreground">{title.sub}</h2>
        </div>
      ) : null}
      <div className="flex flex-col gap-4 md:flex-row center md:justify-between md:flex-wrap">
        <div className="relative flex items-center gap-2">
          <Currency.IconList iconWidth={36} iconHeight={36}>
            <Currency.Icon currency={token0} />
            <Currency.Icon currency={token1} />
          </Currency.IconList>
          {isV4 ? (
            <h1 className={titleClassName}>{pair}</h1>
          ) : (
            <Button
              asChild
              variant="link"
              className="truncate overflow-x-auto !rounded-none font-semibold !text-2xl !text-primary hover:!text-pink"
            >
              <LinkExternal
                href={chain.getAccountUrl(address)}
                className="tracking-wide"
              >
                {pair}
              </LinkExternal>
            </Button>
          )}
          <ProtocolBadge protocol={pool.protocol} size="lg" />
        </div>

        <div className="flex flex-wrap items-center gap-y-5 gap-x-[32px] text-secondary-foreground">
          {apy ? (
            <div className="flex items-center gap-1.5">
              <span className="font-semibold tracking-tighter">APR</span>

              <APRHoverCard pool={pool} smartPoolAPR={apy.vault}>
                <span className="underline decoration-dotted underline-offset-2">
                  {formatPercent(
                    ((typeof apy.vault === 'number' ? apy.vault : apy.fees) ||
                      0) + (apy.rewards || 0),
                  )}
                </span>
              </APRHoverCard>
            </div>
          ) : null}
          {priceRange ? (
            <div className="flex items-center gap-1.5">
              <span className="font-semibold tracking-tighter">
                Price Range
              </span>
              {priceRange}
            </div>
          ) : null}
          <div className="flex items-center gap-1.5">
            <span className="font-semibold tracking-tighter">Fee</span>
            {'isDynamicFee' in pool && pool.isDynamicFee
              ? 'Dynamic'
              : `${pool.swapFee * 100}%`}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-semibold tracking-tighter">Network</span>
            {chain.name}
          </div>
          {[token0, token1].map((token) => {
            if (isV4 && token.isNative) return null

            const tokenAddress = token.wrap().address
            return (
              <div key={token.id} className="flex items-center gap-1.5">
                <span className="font-semibold tracking-tighter">
                  {token.symbol}
                </span>
                <LinkExternal
                  target="_blank"
                  href={chain.getTokenUrl(tokenAddress)}
                >
                  <Button
                    asChild
                    variant="link"
                    size="sm"
                    className="!font-medium !text-secondary-foreground !gap-1"
                  >
                    {shortenAddress(tokenAddress, 4)}
                    <ArrowTopRightOnSquareIcon className="w-3 h-3" />
                  </Button>
                </LinkExternal>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
