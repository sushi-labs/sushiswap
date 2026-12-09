'use client'

import { useIsMounted } from '@sushiswap/hooks'
import format from 'date-fns/format'
import type { EChartsOption } from 'echarts'
import { LineChart } from 'echarts/charts'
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
  getStatsLineStyle,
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

echarts.use([CanvasRenderer, LineChart, TooltipComponent, GridComponent])

export function useTVLChart({
  data,
  chainId,
  protocols,
}: StatsChartProps): GlobalStatsChartCardProps {
  const [timeframe, setTimeframe] = useState<TimeframeOption>('All')

  const isMounted = useIsMounted()

  const { resolvedTheme } = useTheme()

  const { series, combinedTVL } = useMemo(() => {
    const series = alignDayBuckets(
      data,
      protocols,
      'liquidityUSD',
      Date.now() - timeframeToMs[timeframe],
    )
    const combinedTVL = series.reduce(
      (sum, { points }) => sum + (points.at(-1)?.[1] ?? 0),
      0,
    )
    return { series, combinedTVL }
  }, [data, protocols, timeframe])
  const firstSeries = series[0]?.points
  const firstDate = firstSeries?.[0]?.[0]
  const currentDate = firstSeries?.at(-1)?.[0]

  const { value, label, onMouseOver, onMouseLeave } = useChartHover({
    value: combinedTVL,
    label:
      isMounted && currentDate
        ? `${getEvmChainById(chainId).name} · ${format(new Date(currentDate), 'MMM dd, yyyy')}`
        : '',
    chainId,
    timeframe,
  })

  const DEFAULT_OPTION = useMemo<EChartsOption>(() => {
    const zOrder = series
      .map(({ protocol, points }) => ({
        protocol,
        total: points.reduce((sum, [, value]) => sum + value, 0),
      }))
      .sort((a, b) => b.total - a.total)
      .map(({ protocol }) => protocol)

    return {
      animation: false,
      tooltip: getStatsChartTooltip(onMouseOver),
      color: protocols.map((protocol) => statsChartColors[protocol]),
      ...getStatsChartAxes({
        resolvedTheme,
        min: firstDate,
        max: currentDate,
      }),
      series: series.map(({ protocol, points }) => ({
        name: protocol,
        type: 'line',
        ...getStatsLineStyle(statsChartColors[protocol]),
        data: points,
        z: zOrder.indexOf(protocol) + 1,
      })),
    }
  }, [onMouseOver, series, protocols, resolvedTheme, firstDate, currentDate])

  return {
    title: 'Total value locked',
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

export function TVLChart(props: StatsChartProps): React.ReactElement {
  return <GlobalStatsChartCard {...useTVLChart(props)} />
}
