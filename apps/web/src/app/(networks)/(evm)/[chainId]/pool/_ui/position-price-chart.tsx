'use client'

import {
  getV3PoolPriceHistory,
  getV4PoolPriceHistory,
  type SushiSwapV4ChainId,
  type V3PoolPricePeriod,
} from '@sushiswap/graph-client/data-api'
import { Toggle, ToggleGroup } from '@sushiswap/ui'
import { useQuery } from '@tanstack/react-query'
import format from 'date-fns/format'
import type { EChartsOption, MarkLineComponentOption } from 'echarts'
import { LineChart } from 'echarts/charts'
import {
  GridComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  TooltipComponent,
} from 'echarts/components'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import ReactEchartsCore from 'echarts-for-react/lib/core'
import { useTheme } from 'next-themes'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import type { EvmAddress, SushiSwapV3ChainId } from 'sushi/evm'
import type { Hex } from 'viem'
import { SkeletonChart } from '~evm/[chainId]/_ui/skeleton-chart'
import {
  getStatsChartAxes,
  getStatsChartTooltip,
  statsChartColors,
} from '~evm/[chainId]/_ui/stats-chart-options'

echarts.use([
  CanvasRenderer,
  LineChart,
  GridComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  TooltipComponent,
])

const periods: V3PoolPricePeriod[] = ['1D', '1W', '1M', '1Y', 'ALL']
const daysInPeriod = { '1D': 1, '1W': 7, '1M': 30, '1Y': 365 }
const priceFormatter = new Intl.NumberFormat('en', {
  maximumSignificantDigits: 8,
})
const compactFormatter = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumSignificantDigits: 4,
})
const chartHeight = 'h-56 [@container_(min-width:32rem)]:h-80'
const defaultChartColors = {
  text: '#686868',
  foreground: '#181818',
  grid: '#e3e3e3',
  label: '#f2f2f2',
  background: '#ffffff',
  lowerBound: '#3b82f6',
}

function formatPrice(value: number, compact = false): string {
  if (value > 0 && value < (compact ? 0.0001 : 0.000001)) {
    return Number(value.toPrecision(compact ? 4 : 6)).toExponential()
  }
  return (compact ? compactFormatter : priceFormatter).format(value)
}

type PoolPriceSource =
  | { protocol: 'v3'; chainId: SushiSwapV3ChainId; address: EvmAddress }
  | { protocol: 'v4'; chainId: SushiSwapV4ChainId; address: Hex }

interface PriceHistoryProps {
  source: PoolPriceSource
  inverted: boolean
  currentPrice?: number
  priceLower?: number
  priceUpper?: number
  baseSymbol?: string
  quoteSymbol?: string
  heading?: ReactNode
}

export function PositionPriceChart({
  liquidity,
  isPositionLoading,
  supportsPriceHistory,
  ...props
}: PriceHistoryProps & {
  liquidity: bigint | undefined
  isPositionLoading: boolean
  supportsPriceHistory: boolean
}): React.ReactElement {
  if (supportsPriceHistory && liquidity !== undefined && liquidity > 0n) {
    return <PoolPriceHistory {...props} />
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-6">
      {props.heading}
      {supportsPriceHistory && liquidity === undefined && isPositionLoading ? (
        <div
          className={chartHeight}
          role="group"
          aria-busy="true"
          aria-label="Loading price chart"
        >
          <PriceChartSkeleton />
        </div>
      ) : (
        <p
          role="status"
          className={`${chartHeight} flex items-center justify-center rounded-xl border border-dashed border-accent bg-secondary px-4 text-center text-sm text-muted-foreground`}
        >
          {liquidity === 0n
            ? 'This position is closed.'
            : 'Price chart unavailable.'}
        </p>
      )}
    </div>
  )
}

function PriceChartSkeleton(): React.ReactElement {
  return (
    <>
      <div className="[@container_(min-width:32rem)]:hidden">
        <SkeletonChart type="area" height={224} />
      </div>
      <div className="hidden [@container_(min-width:32rem)]:block">
        <SkeletonChart type="area" height={320} />
      </div>
    </>
  )
}

function PoolPriceHistory({
  source,
  inverted,
  currentPrice,
  priceLower,
  priceUpper,
  baseSymbol,
  quoteSymbol,
  heading,
}: PriceHistoryProps): React.ReactElement {
  const [period, setPeriod] = useState<V3PoolPricePeriod>('1W')
  const { resolvedTheme } = useTheme()
  const chartRef = useRef<HTMLDivElement>(null)
  const [chartColors, setChartColors] = useState(defaultChartColors)
  const { protocol, chainId, address } = source
  const chartColor = statsChartColors[protocol]
  const history = useQuery({
    queryKey: [
      `${protocol}-pool-price-history`,
      chainId,
      address.toLowerCase(),
      period,
    ],
    queryFn: ({ signal }) =>
      source.protocol === 'v3'
        ? getV3PoolPriceHistory(
            { chainId: source.chainId, address, period },
            { signal },
          )
        : getV4PoolPriceHistory(
            { chainId: source.chainId, poolId: address, period },
            { signal },
          ),
    staleTime: 60_000,
  })

  useEffect(() => {
    if (!resolvedTheme) return
    // Resolve the canvas colors after the theme provider updates the root class.
    const frame = requestAnimationFrame(() => {
      if (!chartRef.current) return
      const styles = getComputedStyle(chartRef.current)
      setChartColors({
        text:
          styles.getPropertyValue('--muted-foreground').trim() ||
          defaultChartColors.text,
        foreground:
          styles.getPropertyValue('--color').trim() ||
          defaultChartColors.foreground,
        grid:
          styles.getPropertyValue('--accent').trim() || defaultChartColors.grid,
        label:
          styles.getPropertyValue('--muted').trim() || defaultChartColors.label,
        background:
          styles.getPropertyValue('--background').trim() ||
          defaultChartColors.background,
        lowerBound:
          styles.getPropertyValue('--position-lower-bound').trim() ||
          defaultChartColors.lowerBound,
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [resolvedTheme])

  const units =
    quoteSymbol && baseSymbol ? `${quoteSymbol} per ${baseSymbol}` : ''
  const chart = useMemo<
    { option: EChartsOption; description: string } | undefined
  >(() => {
    if (!history.data?.length) return undefined

    const points: [number, number][] = history.data.map(
      ({ timestamp, price }) => [
        timestamp * 1000,
        inverted ? 1 / price : price,
      ],
    )
    const now = Date.now()
    const hasCurrentPrice =
      currentPrice !== undefined &&
      Number.isFinite(currentPrice) &&
      currentPrice > 0
    if (hasCurrentPrice) {
      points.push([now, currentPrice])
    }

    const prices = points.map(([, price]) => price)
    const min = Math.min(...prices)
    const max = Math.max(...prices)
    const historySpan = Math.max(max - min, max * 0.01)
    // Keep distant position bounds from flattening the price history.
    const visibleBounds = ([priceLower, priceUpper] as const).map((bound) =>
      bound !== undefined &&
      bound > 0 &&
      bound >= min - historySpan / 2 &&
      bound <= max + historySpan / 2
        ? bound
        : undefined,
    )
    const plotMin = Math.min(min, ...visibleBounds.map((bound) => bound ?? min))
    const plotMax = Math.max(max, ...visibleBounds.map((bound) => bound ?? max))
    const plotPadding = Math.max(plotMax - plotMin, historySpan) * 0.07
    // Keep ECharts' numeric axis away from its rounding limit for very small quotes.
    const scale = max < 0.000001 ? max : 1
    const labeledPrices = hasCurrentPrice ? [currentPrice] : []
    const labelClearance = (plotMax - plotMin + plotPadding * 2) * 0.08
    const priceLines: MarkLineComponentOption['data'] = []
    for (const [index, bound] of visibleBounds.entries()) {
      if (bound === undefined) continue
      const isLowerBound = index === 0
      const showLabel = labeledPrices.every(
        (price) => Math.abs(price - bound) >= labelClearance,
      )
      priceLines.push({
        yAxis: bound / scale,
        lineStyle: isLowerBound
          ? {
              color: chartColors.lowerBound,
              type: 'solid',
              opacity: 1,
              width: 2,
            }
          : undefined,
        label: {
          show: showLabel,
          formatter: formatPrice(bound, true),
        },
      })
      if (showLabel) {
        labeledPrices.push(bound)
      }
    }
    if (hasCurrentPrice) {
      priceLines.push({
        name: 'Current price',
        yAxis: currentPrice / scale,
        lineStyle: {
          color: chartColor,
          type: 'dotted',
          opacity: 1,
          width: 1.5,
        },
        label: {
          show: true,
          formatter: formatPrice(currentPrice, true),
          color: defaultChartColors.foreground,
          backgroundColor: chartColor,
        },
      })
    }
    const latest = points[points.length - 1]
    const end = latest[0]
    const windowStart =
      period === 'ALL' ? points[0][0] : now - daysInPeriod[period] * 86_400_000
    const start = Math.min(end, Math.max(windowStart, points[0][0]))
    const daysShown = (end - start) / 86_400_000
    const dateFormat =
      daysShown <= 1 ? 'HH:mm' : daysShown <= 90 ? 'MMM d' : 'MMM yy'
    const axes = getStatsChartAxes({
      resolvedTheme,
      dateFormat,
      min: start,
      max: end,
    })
    const xAxis = Array.isArray(axes.xAxis) ? axes.xAxis[0] : axes.xAxis
    // Allow room for compact price chips without shrinking the plot on narrow screens.
    const priceGutter = Math.max(
      50,
      ...[plotMin, plotMax, ...labeledPrices].map(
        (price) => formatPrice(price, true).length * 7 + 20,
      ),
    )
    const option: EChartsOption = {
      animation: false,
      textStyle: { fontFamily: 'Inter Variable, sans-serif' },
      xAxis: [
        {
          ...xAxis,
          axisLabel: {
            ...xAxis?.axisLabel,
            color: chartColors.text,
            margin: 10,
          },
        },
      ],
      grid: { left: 2, right: priceGutter, top: 14, bottom: 25 },
      yAxis: {
        type: 'value',
        position: 'right',
        scale: true,
        min: Math.max(0, plotMin - plotPadding) / scale,
        max: (plotMax + plotPadding) / scale,
        splitNumber: 3,
        axisLabel: {
          color: chartColors.text,
          fontSize: 11,
          hideOverlap: true,
          formatter: (value: number) => {
            const price = value * scale
            return labeledPrices.some(
              (label) => Math.abs(label - price) < labelClearance,
            )
              ? ''
              : formatPrice(price, true)
          },
        },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: chartColors.grid } },
      },
      tooltip: {
        ...getStatsChartTooltip((params) => {
          const item = Array.isArray(params) ? params[0] : params
          const point = item && points[item.dataIndex]
          return point
            ? `${formatPrice(point[1])} ${units}\n${format(point[0], 'MMM d, yyyy p')}`
            : ''
        }),
        renderMode: 'richText',
        confine: true,
        padding: [6, 10],
        backgroundColor: chartColors.background,
        borderColor: chartColors.grid,
        borderWidth: 1,
        textStyle: { color: chartColors.foreground, fontSize: 12 },
      },
      series: [
        {
          type: 'line',
          data: points.map(([time, price]) => [time, price / scale]),
          showSymbol: start === end,
          symbol: 'circle',
          symbolSize: 5,
          itemStyle: { color: chartColor },
          lineStyle: { color: chartColor, width: 2 },
          areaStyle: {
            color: chartColor,
            opacity: 0.08,
            origin: 'start',
          },
          markArea: {
            silent: true,
            itemStyle: {
              color: chartColor,
              opacity: 0.035,
              borderWidth: 0,
            },
            data:
              priceLower !== undefined && priceUpper !== undefined
                ? [
                    [
                      { yAxis: priceLower / scale },
                      { yAxis: priceUpper / scale },
                    ],
                  ]
                : [],
          },
          markLine: {
            silent: true,
            // ECharts otherwise rounds marker coordinates to two decimal places.
            precision: -1,
            symbol: 'none',
            label: {
              show: false,
              position: 'end',
              distance: 8,
              color: chartColors.foreground,
              backgroundColor: chartColors.label,
              borderRadius: 5,
              padding: [3, 6],
              fontSize: 11,
              fontWeight: 600,
            },
            lineStyle: {
              color: chartColors.text,
              type: 'dotted',
              opacity: 0.6,
              width: 1,
            },
            data: priceLines,
          },
          markPoint: hasCurrentPrice
            ? {
                silent: true,
                symbol: 'circle',
                symbolSize: 9,
                label: { show: false },
                itemStyle: {
                  color: chartColor,
                  borderColor: chartColors.background,
                  borderWidth: 2,
                },
                data: [
                  { name: 'Current price', coord: [end, currentPrice / scale] },
                ],
              }
            : undefined,
        },
      ],
    }
    return {
      option,
      description: `Prices ranged from ${formatPrice(min)} to ${formatPrice(max)} ${units}. The latest price was ${formatPrice(latest[1])} ${units}.`,
    }
  }, [
    history.data,
    currentPrice,
    inverted,
    period,
    priceLower,
    priceUpper,
    resolvedTheme,
    units,
    chartColors,
    chartColor,
  ])

  return (
    <div
      ref={chartRef}
      className="flex w-full min-w-0 flex-col gap-4 sm:gap-6 [--position-lower-bound:theme(colors.blue.DEFAULT)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        {heading}
        <ToggleGroup
          role="group"
          aria-label="Price history timeframe"
          variant="ghost"
          className="w-full [@container_(min-width:24rem)]:ml-auto [@container_(min-width:24rem)]:w-fit"
        >
          {periods.map((value) => (
            <Toggle
              key={value}
              variant="ghost"
              size="sm"
              className="flex-auto whitespace-nowrap !px-1 [@container_(min-width:24rem)]:!px-3"
              aria-label={value}
              pressed={period === value}
              onPressedChange={() => setPeriod(value)}
            >
              {value}
            </Toggle>
          ))}
        </ToggleGroup>
      </div>
      <div
        className={`relative w-full ${chartHeight}`}
        aria-busy={history.isLoading}
      >
        {history.isLoading ? (
          <PriceChartSkeleton />
        ) : chart ? (
          <div
            role="img"
            aria-label={`Pool price history${units ? ` in ${units}` : ''}, ${period === 'ALL' ? 'all time' : period}`}
            aria-description={chart.description}
            className="h-full w-full"
          >
            <ReactEchartsCore
              echarts={echarts}
              option={chart.option}
              notMerge
              className="h-full w-full"
              style={{ height: '100%' }}
            />
          </div>
        ) : (
          <p
            role="status"
            className="flex h-full items-center justify-center text-sm text-muted-foreground"
          >
            {history.isError
              ? 'Price history is unavailable.'
              : 'No price history for this period.'}
          </p>
        )}
      </div>
    </div>
  )
}
