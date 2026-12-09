import type { AnalyticsDayBuckets } from '@sushiswap/graph-client/data-api'
import type { StatsChartProtocol } from './global-stats-charts'

interface AlignedSeries {
  protocol: StatsChartProtocol
  points: [number, number][]
}

/** Quiet days have no volume and retain the last known TVL. */
export function alignDayBuckets(
  data: AnalyticsDayBuckets,
  protocols: readonly StatsChartProtocol[],
  metric: 'liquidityUSD' | 'volumeUSD',
  since: number,
): AlignedSeries[] {
  const dates = [
    ...new Set(
      protocols.flatMap((protocol) =>
        data[protocol].map((bucket) => bucket.date),
      ),
    ),
  ].sort((a, b) => a - b)

  return protocols.map((protocol) => {
    const values = new Map(
      data[protocol].map((bucket) => [bucket.date, bucket[metric]]),
    )
    const points: [number, number][] = []
    let previous = 0

    for (const date of dates) {
      const value =
        values.get(date) ?? (metric === 'liquidityUSD' ? previous : 0)
      previous = value
      const timestamp = date * 1000
      if (timestamp >= since) points.push([timestamp, value])
    }

    return { protocol, points }
  })
}
