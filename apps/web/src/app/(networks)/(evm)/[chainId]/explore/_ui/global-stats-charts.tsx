'use client'
import {
  type AnalyticsDayBuckets,
  isPoolChainId,
} from '@sushiswap/graph-client/data-api'
import { useIsMounted } from '@sushiswap/hooks'
import ms from 'ms'
import { type FC, Suspense } from 'react'
import { useAnalyticsDayBuckets } from 'src/lib/hooks/react-query/explore/use-analytics-day-buckets'
import { getPoolProtocols } from 'src/lib/pool/pool-protocols'
import { type EvmChainId, SushiSwapProtocol } from 'sushi/evm'
import { GlobalStatsChartsLayout } from './global-stats-chart-card'
import { GlobalStatsLoading } from './global-stats-loading'
import { useTVLChart } from './tvl-chart'
import { useVolumeChart } from './volume-chart'

export type StatsChartProtocol = keyof AnalyticsDayBuckets

interface GlobalStatsChartsProps {
  chainId: EvmChainId
  protocols: readonly StatsChartProtocol[]
}

export interface StatsChartProps extends GlobalStatsChartsProps {
  data: AnalyticsDayBuckets
}

const chartProtocols = [
  [SushiSwapProtocol.SUSHISWAP_V2, 'v2'],
  [SushiSwapProtocol.SUSHISWAP_V3, 'v3'],
  [SushiSwapProtocol.SUSHISWAP_V4, 'v4'],
] as const

export function GlobalStatsCharts({
  chainId,
}: {
  chainId: EvmChainId
}): React.ReactElement {
  const poolProtocols = getPoolProtocols(chainId)
  const protocols = chartProtocols
    .filter(([protocol]) => poolProtocols.includes(protocol))
    .map(([, series]) => series)
  const props = { chainId, protocols }

  return (
    <Suspense fallback={<GlobalStatsLoading {...props} />}>
      <_GlobalStatsCharts {...props} />
    </Suspense>
  )
}

export const TIMEFRAME_OPTIONS = ['1W', '1M', '3M', 'All'] as const

export type TimeframeOption = (typeof TIMEFRAME_OPTIONS)[number]

export const timeframeToMs: Record<TimeframeOption, number> = {
  '1W': ms('7d'),
  '1M': ms('30d'),
  '3M': ms('90d'),
  All: Number.MAX_SAFE_INTEGER,
}

const _GlobalStatsCharts: FC<GlobalStatsChartsProps> = ({
  chainId,
  protocols,
}) => {
  const { data: dayBuckets, isLoading } = useAnalyticsDayBuckets({
    chainId,
    enabled: isPoolChainId(chainId),
  })
  const isMounted = useIsMounted()

  if (isLoading || !dayBuckets || !isMounted) {
    return <GlobalStatsLoading chainId={chainId} protocols={protocols} />
  }

  return (
    <GlobalStatsChartsContent
      chainId={chainId}
      data={dayBuckets}
      protocols={protocols}
    />
  )
}

function GlobalStatsChartsContent(props: StatsChartProps): React.ReactElement {
  const tvl = useTVLChart(props)
  const volume = useVolumeChart(props)

  return (
    <GlobalStatsChartsLayout
      charts={[
        { value: 'tvl', ...tvl },
        { value: 'volume', ...volume },
      ]}
    />
  )
}
