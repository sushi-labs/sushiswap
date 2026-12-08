'use client'

import type { VaultV1 } from '@sushiswap/graph-client/data-api'
import { classNames, Toggle, ToggleGroup } from '@sushiswap/ui'
import format from 'date-fns/format'
import type { EChartsOption } from 'echarts'
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import ReactEchartsCore from 'echarts-for-react/lib/core'
import { useTheme } from 'next-themes'
import { type ReactElement, useMemo, useState } from 'react'
import { useAllocationAsset } from 'src/lib/hooks/use-allocation-asset'
import { formatPercent, formatUSD } from 'sushi'
import { EvmToken } from 'sushi/evm'
import {
  getStatsChartAxes,
  getStatsChartTooltip,
  getStatsLineStyle,
  statsChartColors,
} from '~evm/[chainId]/_ui/stats-chart-options'
import { VAULT_CHART_HEIGHT, VaultMetricCard } from './vault-metric-card'

const PERIODS = [
  { label: '7D', days: 7 },
  { label: '14D', days: 14 },
  { label: '30D', days: 30 },
  { label: 'All', days: Number.POSITIVE_INFINITY },
] as const
const DAY_MS = 24 * 60 * 60 * 1000
const historyDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

export type VaultHistoryPoint = [timestamp: number, value: number]

const METRICS = {
  apr: {
    name: 'Fee APR',
    title: 'Estimated APR',
    periodLabel: 'APR history period',
    format: formatPercent,
  },
  tvl: {
    name: 'Vault TVL',
    title: 'Total Value Locked',
    periodLabel: 'TVL history period',
    format: (value: number) => formatUSD(value).toUpperCase(),
  },
}

echarts.use([
  CanvasRenderer,
  BarChart,
  LineChart,
  TooltipComponent,
  GridComponent,
])

export function VaultHistoryChart({
  metric,
  value,
  history,
  token0,
}: {
  metric: keyof typeof METRICS
  value: number
  history: VaultHistoryPoint[]
  token0: VaultV1['token0']
}): ReactElement {
  const { resolvedTheme } = useTheme()
  const firstToken = useMemo(() => new EvmToken(token0), [token0])
  const { color } = useAllocationAsset({ currency: firstToken })
  const chartColor = color ?? statsChartColors.v3
  const { format: formatValue, name, title, periodLabel } = METRICS[metric]
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>(PERIODS[1])
  const latest = history.at(-1)?.[0]
  const points = useMemo(() => {
    if (latest === undefined || period.days === Number.POSITIVE_INFINITY) {
      return history
    }

    const cutoff = latest - period.days * DAY_MS
    return history.filter(([date]) => date >= cutoff)
  }, [history, latest, period])

  const option = useMemo<EChartsOption>(
    () => ({
      animation: false,
      ...getStatsChartAxes({ resolvedTheme, dateFormat: 'MMM d' }),
      yAxis: {
        type: 'value',
        ...(metric === 'apr' ? { min: 0 } : { scale: true }),
        splitNumber: 4,
        axisLabel: {
          color: '#A0A0A0',
          formatter: formatValue,
        },
        splitLine: {
          lineStyle: {
            type: 'dashed',
            color: resolvedTheme === 'light' ? '#e3e3e3' : '#3b3b3b',
          },
        },
      },
      tooltip: {
        ...getStatsChartTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          const point = item && points[item.dataIndex]

          return point
            ? `${format(point[0], 'MMM d, yyyy p')} · ${formatValue(point[1])}`
            : ''
        }),
        confine: true,
        padding: [8, 12],
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'var(--accent)',
        backgroundColor: 'var(--secondary)',
        textStyle: { color: 'var(--color)', fontSize: 12 },
      },
      series: [
        metric === 'apr'
          ? {
              type: 'bar',
              name,
              data: points,
              barMaxWidth: 24,
              itemStyle: { color: chartColor, borderRadius: [3, 3, 0, 0] },
            }
          : {
              type: 'line',
              name,
              data: points,
              ...getStatsLineStyle(chartColor),
              showSymbol: points.length === 1,
              itemStyle: { color: chartColor },
            },
      ],
    }),
    [chartColor, formatValue, metric, name, points, resolvedTheme],
  )

  return (
    <VaultMetricCard
      title={title}
      value={formatValue(value)}
      action={
        history.length > 0 && (
          <ToggleGroup variant="ghost" role="group" aria-label={periodLabel}>
            {PERIODS.map((option) => (
              <Toggle
                variant="ghost"
                key={option.label}
                size="xs"
                pressed={period === option}
                onClick={() => setPeriod(option)}
              >
                {option.label}
              </Toggle>
            ))}
          </ToggleGroup>
        )
      }
    >
      {latest !== undefined ? (
        <figure>
          <figcaption className="text-xs text-muted-foreground">
            {name} history through {historyDateFormatter.format(latest)}
          </figcaption>
          <ReactEchartsCore
            echarts={echarts}
            option={option}
            notMerge
            style={{ height: VAULT_CHART_HEIGHT }}
          />
        </figure>
      ) : (
        <p
          className={classNames(
            'grid place-items-center text-center text-sm text-muted-foreground',
            metric === 'tvl' && 'min-h-16 py-4 lg:h-60',
          )}
          style={metric === 'apr' ? { height: VAULT_CHART_HEIGHT } : undefined}
        >
          {name} history is unavailable.
        </p>
      )}
    </VaultMetricCard>
  )
}
