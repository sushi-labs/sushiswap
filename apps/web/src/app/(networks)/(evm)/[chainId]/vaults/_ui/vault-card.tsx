import {
  ChevronRightIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline'
import type { SmartPoolsV1 } from '@sushiswap/graph-client/data-api'
import { buttonVariants, Card, classNames, LinkInternal } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import type { RobinhoodStockToken } from 'src/lib/robinhood/stock-tokens'
import { formatPercent, formatUSD } from 'sushi'
import { SushiSwapProtocol } from 'sushi/evm'
import { APRHoverCard } from '~evm/[chainId]/_ui/apr-hover-card'
import { getVaultHref, getVaultIdentity } from '../_lib/vaults'
import { VaultIdentityIcon } from './vault-identity-icon'

type Vault = SmartPoolsV1[number]

export function VaultCard({
  vault,
  stockTokens,
}: {
  vault: Vault
  stockTokens?: readonly RobinhoodStockToken[]
}): ReactElement {
  const identity = getVaultIdentity(vault, stockTokens)
  const { pair, strategy, subtitle, title } = identity
  const href = getVaultHref(vault)

  return (
    <Card
      variant="outline"
      className="group/vault-card isolate grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-2.5 transition-colors hover:border-muted-foreground/40 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 md:min-h-28 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_auto] md:bg-secondary md:p-5 xl:gap-x-6 xl:px-6"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center md:size-14">
          <VaultIdentityIcon identity={identity} />
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2
            className="truncate text-sm font-semibold md:text-base"
            title={title}
          >
            <LinkInternal
              href={href}
              aria-label={`View details for ${title} ${strategy}`}
              className="hover:underline after:absolute after:inset-0 after:z-20 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-pink md:after:rounded-2xl"
            >
              {title}
            </LinkInternal>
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
            href={getVaultHref(vault, 'deposit')}
            aria-label={`Deposit into ${pair} ${strategy}`}
            className={buttonVariants({
              className:
                'relative z-30 w-28 min-[375px]:w-32 md:w-28 max-md:min-h-9 max-md:h-9',
            })}
          >
            Deposit
          </LinkInternal>
        )}
        <span
          aria-hidden="true"
          className={classNames(
            'items-center gap-1 text-xs text-muted-foreground group-hover/vault-card:text-primary',
            vault.isDeprecated ? 'inline-flex' : 'hidden md:inline-flex',
          )}
        >
          View details{' '}
          <ChevronRightIcon aria-hidden="true" className="size-3" />
        </span>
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
            className="relative z-30 flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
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
