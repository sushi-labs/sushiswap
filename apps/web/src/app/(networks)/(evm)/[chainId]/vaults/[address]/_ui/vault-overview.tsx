import type { VaultV1 } from '@sushiswap/graph-client/data-api'
import { Card } from '@sushiswap/ui'
import { unstable_cache } from 'next/cache'
import { type ReactElement, Suspense } from 'react'
import { getSteerVaultAprTimeseries } from 'src/lib/steer/fetchers/get-vault-apr-timeseries'
import { getSteerVaultTvlTimeseries } from 'src/lib/steer/fetchers/get-vault-tvl-timeseries'
import { formatPercent, formatUSD } from 'sushi'
import { getEvmChainById } from 'sushi/evm'
import { SkeletonChart } from '~evm/[chainId]/_ui/skeleton-chart'
import { getVaultStrategyName } from '../../_lib/vaults'
import { VaultAprChart, type VaultAprPoint } from './vault-apr-chart'
import { VaultHistoryChart } from './vault-history-chart'
import { VAULT_CHART_HEIGHT, VaultMetricCard } from './vault-metric-card'

const getCachedVaultAprHistory = unstable_cache(
  (vaultId: VaultV1['id']) => getSteerVaultAprTimeseries({ vaultId }),
  ['steer-vault-apr-history'],
  { revalidate: 15 * 60 },
)

const getCachedVaultTvlHistory = unstable_cache(
  getSteerVaultTvlTimeseries,
  ['steer-vault-tvl-history'],
  { revalidate: 15 * 60 },
)

interface VaultOverviewProps {
  vault: VaultV1
  pair: string
  apr: number
}

async function VaultAprHistory({
  vault,
  apr,
}: {
  vault: VaultV1
  apr: number
}): Promise<ReactElement> {
  const series = await getCachedVaultAprHistory(vault.id).catch(() => null)
  const asOf = Date.now()
  const history = (Array.isArray(series) ? series : [])
    .filter(
      (item) =>
        Number.isSafeInteger(item?.endTime) &&
        item.endTime > 0 &&
        item.endTime * 1000 <= asOf &&
        Number.isFinite(item.feeApr) &&
        item.feeApr >= 0,
    )
    .map<VaultAprPoint>(({ endTime, feeApr }) => [endTime * 1000, feeApr])
    .sort(([first], [second]) => first - second)

  return <VaultAprChart apr={apr} history={history} token0={vault.token0} />
}

async function VaultTvlHistory({
  vault,
}: {
  vault: VaultV1
}): Promise<ReactElement> {
  const { address, chainId, token0, token1 } = vault
  const history = await getCachedVaultTvlHistory({
    vault: {
      address,
      chainId,
      token0: { address: token0.address, decimals: token0.decimals },
      token1: { address: token1.address, decimals: token1.decimals },
    },
  }).catch(() => [])

  return (
    <VaultHistoryChart
      metric="tvl"
      value={vault.reserveUSD}
      history={history}
      token0={token0}
    />
  )
}

export function VaultOverview({
  vault,
  pair,
  apr,
}: VaultOverviewProps): ReactElement {
  const rows = [
    ['Network', getEvmChainById(vault.chainId).name],
    ['Pool', pair],
    ['Strategy', getVaultStrategyName(vault)],
  ]

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Suspense
        fallback={
          <VaultMetricCard
            title="Total Value Locked"
            value={formatUSD(vault.reserveUSD).toUpperCase()}
          >
            <div role="status">
              <span className="sr-only">Loading vault TVL history</span>
              <SkeletonChart type="area" height={VAULT_CHART_HEIGHT} />
            </div>
          </VaultMetricCard>
        }
      >
        <VaultTvlHistory vault={vault} />
      </Suspense>
      <Suspense
        fallback={
          <VaultMetricCard title="Estimated APR" value={formatPercent(apr)}>
            <div role="status">
              <span className="sr-only">Loading fee APR history</span>
              <SkeletonChart type="bar" height={VAULT_CHART_HEIGHT} />
            </div>
          </VaultMetricCard>
        }
      >
        <VaultAprHistory vault={vault} apr={apr} />
      </Suspense>
      <Card variant="outline" className="space-y-3 p-4 sm:p-6">
        <h2 className="text-xl font-semibold">About this vault</h2>
        <p className="break-words text-sm text-muted-foreground sm:text-base">
          {vault.description?.trim() ||
            `Provide liquidity to the ${pair} pool. The vault manages liquidity ranges on your behalf.`}
        </p>
        <a
          className="inline-block text-sm font-semibold text-pink hover:underline sm:text-base"
          href="https://www.sushi.com/blog/faq-smart-pools"
          target="_blank"
          rel="noopener noreferrer"
        >
          How it works
        </a>
      </Card>
      <Card variant="outline" className="space-y-2 p-4 sm:p-6">
        <h2 className="text-xl font-semibold">Vault details</h2>
        <dl className="divide-y divide-accent text-sm text-muted-foreground sm:text-base">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="shrink-0">{label}</dt>
              <dd className="min-w-0 break-words text-right">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  )
}
