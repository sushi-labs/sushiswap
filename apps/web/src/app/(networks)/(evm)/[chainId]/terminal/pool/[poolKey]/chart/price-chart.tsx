'use client'
import type {
  TerminalCandles,
  TerminalDefinition,
  TerminalPoolKey,
} from '@sushiswap/graph-client/data-api'
import { Card } from '@sushiswap/ui'
import { useTheme } from 'next-themes'
import type {
  IChartingLibraryWidget,
  ResolutionString,
} from 'public/trading-view/charting_library/charting_library'
import { useEffect, useRef, useState } from 'react'
import { getBaseQuoteTokens } from '../../../_lib/get-base-quote-tokens'
import { applyChromeTheme, chartThemeOptions } from './chart-theme'
import { terminalDatafeed } from './datafeed'

export function PriceChart({
  pool,
  definition,
  initial,
}: {
  pool: TerminalPoolKey
  definition: TerminalDefinition
  initial: TerminalCandles
}) {
  const [view, setView] = useState({
    page: initial,
    resolution: '5' as ResolutionString,
  })

  const {
    base: { symbol },
  } = getBaseQuoteTokens(definition, view.page.context.quoteToken)

  const container = useRef<HTMLDivElement>(null)
  const { resolvedTheme } = useTheme()
  // Newest candles per resolution for `view`. A route Next hides in
  // <Activity> re-runs the effect when shown again, so the rebuilt chart
  // resumes from these instead of the server-rendered page's cursor.
  const candles = useRef<{
    view: typeof view
    snapshots: Map<string, TerminalCandles>
  } | null>(null)

  useEffect(() => {
    let active = true
    let chart: IChartingLibraryWidget | undefined
    if (candles.current?.view !== view)
      candles.current = { view, snapshots: new Map() }
    const data = terminalDatafeed(
      pool,
      symbol,
      view.resolution,
      view.page,
      candles.current.snapshots,
      () => chart?.activeChart().resetData(),
      // Live state is surfaced on the trade tape, which shares the backend stream.
      () => {},
      (resolution, page) => {
        if (active) setView({ resolution, page })
      },
    )
    void import(
      'public/trading-view/charting_library/charting_library.esm.js'
    ).then(({ widget }) => {
      if (!active || !container.current) return
      // Read after the theme class is applied so the chart matches its card.
      const { palette, ...theme } = chartThemeOptions()
      const created = new widget({
        container: container.current,
        autosize: true,
        symbol: pool,
        locale: 'en',
        interval: view.resolution,
        library_path: '/trading-view/charting_library/',
        theme: resolvedTheme === 'light' ? 'light' : 'dark',
        ...theme,
        datafeed: data.feed,
        enabled_features: [
          'iframe_loading_compatibility_mode',
          'seconds_resolution',
        ],
        custom_css_url: '/trading-view-chart.css',
        disabled_features: [
          'header_symbol_search',
          'header_compare',
          'symbol_search_hot_key',
          'header_saveload',
        ],
      })
      chart = created
      created.onChartReady(() => {
        if (active) applyChromeTheme(created, palette)
      })
    })
    return () => {
      active = false
      // Before remove(), whose unsubscribeBars would drop the snapshots.
      data.close()
      chart?.remove()
    }
  }, [pool, symbol, view, resolvedTheme])

  return (
    <Card
      aria-label={`${symbol} price chart`}
      className="h-[480px] overflow-hidden"
      ref={container}
    />
  )
}
