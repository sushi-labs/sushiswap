import type { PortfolioValueHistoryPoint } from '@sushiswap/graph-client/data-api'
import format from 'date-fns/format'
import type { EChartsOption } from 'echarts'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import ReactEchartsCore from 'echarts-for-react/lib/core'
import { useTheme } from 'next-themes'
import { type ReactElement, useMemo } from 'react'
import { useFiatCurrency } from 'src/lib/fiat-currency/fiat-currency-context'
import {
  getStatsChartTooltip,
  getStatsLineStyle,
} from '~evm/[chainId]/_ui/stats-chart-options'

echarts.use([CanvasRenderer, LineChart, GridComponent, TooltipComponent])

const chartColor = '#FA52A0'

export function PortfolioValuePlot({
  points,
  dateFormat,
}: {
  points: PortfolioValueHistoryPoint[]
  dateFormat: string
}): ReactElement {
  const { resolvedTheme } = useTheme()
  const { formatFiat } = useFiatCurrency()
  const option = useMemo<EChartsOption>(() => {
    const isDark = resolvedTheme === 'dark' || resolvedTheme === 'black'
    const first = points[0].timestamp * 1000
    const last = points[points.length - 1].timestamp * 1000

    return {
      animation: false,
      grid: { top: 10, left: 8, right: 8, bottom: 0, containLabel: true },
      tooltip: {
        ...getStatsChartTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          const point = item && points[item.dataIndex]
          return point
            ? `${format(point.timestamp * 1000, 'MMM d, yyyy p')} · ${formatFiat(point.totalUSD)}`
            : ''
        }),
        confine: true,
        padding: [8, 12],
        borderRadius: 12,
        borderWidth: 1,
        borderColor: isDark ? '#3b3b3b' : '#e3e3e3',
        backgroundColor: isDark ? '#202020' : '#FFFFFF',
        textStyle: { color: isDark ? '#ffffff' : '#181818', fontSize: 12 },
      },
      xAxis: {
        type: 'time',
        min: first < last ? first : undefined,
        max: first < last ? last : undefined,
        splitNumber: 4,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          hideOverlap: true,
          margin: 12,
          color: isDark ? '#A0A0A0' : '#71717A',
          formatter: (value: number) => format(value, dateFormat),
        },
      },
      yAxis: {
        type: 'value',
        scale: true,
        splitNumber: 3,
        axisLabel: { show: false },
        splitLine: {
          lineStyle: { type: 'dashed', color: isDark ? '#3b3b3b' : '#e3e3e3' },
        },
      },
      series: [
        {
          name: 'Portfolio value',
          type: 'line',
          ...getStatsLineStyle(chartColor),
          smooth: false,
          showSymbol: true,
          symbol: 'circle',
          symbolSize: (_, item) =>
            item.dataIndex === points.length - 1 ? 8 : 0,
          itemStyle: { color: chartColor },
          data: points.map(({ timestamp, totalUSD }) => [
            timestamp * 1000,
            totalUSD,
          ]),
        },
      ],
    }
  }, [points, dateFormat, resolvedTheme, formatFiat])

  return (
    <div className="h-full" role="img" aria-label="Portfolio value over time">
      <ReactEchartsCore
        echarts={echarts}
        option={option}
        notMerge
        style={{ height: '100%' }}
      />
    </div>
  )
}
