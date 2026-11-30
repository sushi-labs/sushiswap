import {
  ChevronRightIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline'
import type { SmartPoolsV1 } from '@sushiswap/graph-client/data-api'
import {
  buttonVariants,
  Card,
  Currency,
  classNames,
  LinkInternal,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import type { ReactElement } from 'react'
import {
  isRobinhoodStockToken,
  type RobinhoodStockToken,
} from 'src/lib/robinhood/stock-tokens'
import { formatPercent, formatUSD } from 'sushi'
import {
  EvmChainId,
  EvmToken,
  SushiSwapProtocol,
  unwrapEvmToken,
} from 'sushi/evm'
import { APRHoverCard } from '~evm/[chainId]/_ui/apr-hover-card'
import { getVaultHref, getVaultStrategyName } from '../_lib/vaults'

type Vault = SmartPoolsV1[number]

export function VaultCard({
  vault,
  stockTokens,
}: {
  vault: Vault
  stockTokens?: readonly RobinhoodStockToken[]
}): ReactElement {
  const token0 = unwrapEvmToken(new EvmToken(vault.token0))
  const token1 = unwrapEvmToken(new EvmToken(vault.token1))
  const pair = `${token0.symbol} / ${token1.symbol}`
  const strategy = getVaultStrategyName(vault)
  const href = getVaultHref(vault)
  const stockTokensInPair =
    vault.chainId === EvmChainId.ROBINHOOD
      ? [vault.token0, vault.token1].filter((token) =>
          isRobinhoodStockToken(token, stockTokens),
        )
      : []
  const stockToken =
    stockTokensInPair.length === 1 ? stockTokensInPair[0] : undefined
  const title =
    stockToken?.name?.replace(/ • Robinhood Token$/, '') ||
    stockToken?.symbol ||
    pair
  const subtitle = stockToken ? pair : strategy

  return (
    <Card
      variant="outline"
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-2.5 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 md:min-h-28 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_auto] md:bg-secondary md:p-5 xl:gap-x-6 xl:px-6"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center md:size-14">
          {stockToken ? (
            <NetworkIcon
              aria-hidden="true"
              type="naked"
              chainId={EvmChainId.ROBINHOOD}
              className="size-full rounded-xl"
            />
          ) : (
            <Currency.IconList iconWidth={28} iconHeight={28}>
              <Currency.Icon currency={token0} disableLink />
              <Currency.Icon currency={token1} disableLink />
            </Currency.IconList>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2
            className="truncate text-sm font-semibold md:text-base"
            title={title}
          >
            {title}
          </h2>
          <p
            className="truncate text-xs text-muted-foreground"
            title={subtitle}
          >
            {subtitle}
          </p>
        </div>
      </div>
      <VaultCardMetrics vault={vault} />
      <div className="col-start-2 row-start-1 flex flex-col items-end gap-2 md:col-start-3">
        {vault.isDeprecated ? (
          <span className="text-xs text-muted-foreground">Deprecated</span>
        ) : (
          <LinkInternal
            href={href}
            aria-label={`Deposit into ${pair} ${strategy}`}
            className={buttonVariants({
              className:
                'w-28 min-[375px]:w-32 md:w-28 max-md:min-h-9 max-md:h-9',
            })}
          >
            Deposit
          </LinkInternal>
        )}
        <LinkInternal
          href={href}
          aria-label={`View details for ${pair} ${strategy}`}
          className={classNames(
            'items-center gap-1 text-xs text-muted-foreground hover:text-primary',
            vault.isDeprecated ? 'inline-flex' : 'hidden md:inline-flex',
          )}
        >
          View details{' '}
          <ChevronRightIcon aria-hidden="true" className="size-3" />
        </LinkInternal>
      </div>
    </Card>
  )
}

function VaultCardMetrics({ vault }: { vault: Vault }): ReactElement {
  const tvl = formatUSD(
    Number.isFinite(vault.vaultLiquidityUSD) ? vault.vaultLiquidityUSD : 0,
  ).toUpperCase()

  return (
    <div className="col-span-2 flex flex-wrap gap-x-6 gap-y-1 md:col-span-1 md:gap-x-4 xl:gap-x-10">
      <div className="flex items-center gap-1.5 md:min-w-[5rem] md:flex-col md:items-start">
        <APRHoverCard
          pool={{
            id: vault.id,
            address: vault.poolAddress,
            chainId: vault.chainId,
            protocol: SushiSwapProtocol.SUSHISWAP_V3,
            feeApr1d: vault.feeApr1d,
            incentiveApr: vault.incentiveApr,
            isIncentivized: vault.isIncentivized,
            wasIncentivized: vault.wasIncentivized,
          }}
          smartPoolAPR={vault.stakedApr1d}
        >
          <button
            type="button"
            aria-label="Estimated APR breakdown"
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
          >
            Est. APR
            <InformationCircleIcon aria-hidden="true" className="size-3.5" />
          </button>
        </APRHoverCard>
        <span className="text-sm font-medium tabular-nums md:text-xl md:font-normal">
          {formatPercent(vault.stakedAndIncentiveApr1d)}
        </span>
      </div>
      <div className="flex items-center gap-1.5 md:flex-col md:items-start">
        <span className="text-xs text-muted-foreground">TVL</span>
        <span className="text-sm font-medium tabular-nums md:text-xl md:font-normal">
          {tvl}
        </span>
      </div>
    </div>
  )
}
