'use client'

import type { EChartsOption } from 'echarts'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import ReactEchartsCore from 'echarts-for-react/lib/core'
import { useTheme } from 'next-themes'
import { useMemo, useState } from 'react'
import { formatUSD } from 'sushi'
import { getEvmChainById } from 'sushi/evm'
import {
  getStatsChartAxes,
  getStatsChartTooltip,
  statsChartColors,
} from '../../_ui/stats-chart-options'
import { alignDayBuckets } from './align-day-buckets'
import {
  GlobalStatsChartCard,
  type GlobalStatsChartCardProps,
} from './global-stats-chart-card'
import {
  type StatsChartProps,
  type TimeframeOption,
  timeframeToMs,
} from './global-stats-charts'
import { useChartHover } from './use-chart-hover'

echarts.use([CanvasRenderer, BarChart, TooltipComponent, GridComponent])

const TIMEFRAME_LABELS: Record<TimeframeOption, string> = {
  '1W': 'Past week',
  '1M': 'Past month',
  '3M': 'Past 3 months',
  All: 'Available history',
}

export function useVolumeChart({
  data,
  chainId,
  protocols,
}: StatsChartProps): GlobalStatsChartCardProps {
  const [timeframe, setTimeframe] = useState<TimeframeOption>('1M')
  const { resolvedTheme } = useTheme()
  const periodLabel = `${getEvmChainById(chainId).name} · ${TIMEFRAME_LABELS[timeframe]}`

  const { series, totalVolume } = useMemo(() => {
    const series = alignDayBuckets(
      data,
      protocols,
      'volumeUSD',
      Date.now() - timeframeToMs[timeframe],
    )
    const totalVolume = series.reduce(
      (sum, { points }) =>
        points.reduce((total, [, value]) => total + value, sum),
      0,
    )
    return { series, totalVolume }
  }, [data, protocols, timeframe])

  const { value, label, onMouseOver, onMouseLeave } = useChartHover({
    value: totalVolume,
    label: periodLabel,
    chainId,
    timeframe,
  })

  const DEFAULT_OPTION = useMemo<EChartsOption>(() => {
    return {
      animation: false,
      tooltip: getStatsChartTooltip(onMouseOver),
      color: protocols.map((protocol) => statsChartColors[protocol]),
      ...getStatsChartAxes({ resolvedTheme }),
      series: series.map(({ protocol, points }, i) => {
        const topRadius = i === series.length - 1 ? 2 : 0
        const bottomRadius = i === 0 ? 2 : 0

        return {
          name: protocol,
          type: 'bar',
          stack: 'a',
          data: points,
          itemStyle: {
            color: statsChartColors[protocol],
            borderRadius: [topRadius, topRadius, bottomRadius, bottomRadius],
          },
        }
      }),
    }
  }, [onMouseOver, protocols, resolvedTheme, series])

  return {
    title: 'Trading volume',
    timeframe,
    onTimeframeChange: setTimeframe,
    protocols,
    onDeselect: onMouseLeave,
    summary: (
      <>
        <span className="text-2xl sm:text-3xl text-primary">
          {formatUSD(value)}
        </span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </>
    ),
    children: (
      <ReactEchartsCore
        key={protocols.join(',')}
        option={DEFAULT_OPTION}
        echarts={echarts}
        style={{ height: 200 }}
        onEvents={{
          globalout: onMouseLeave,
        }}
      />
    ),
  }
}

export function VolumeChart(props: StatsChartProps): React.ReactElement {
  return <GlobalStatsChartCard {...useVolumeChart(props)} />
}
