'use client'

import type { V3Pool, V4Pool } from '@sushiswap/graph-client/data-api'
import { Card } from '@sushiswap/ui'
import { type ReactElement, type ReactNode, useState } from 'react'
import { PoolChartGraph } from './pool-chart-graph'
import { PoolChartPeriod, PoolChartPeriods } from './pool-chart-periods'
import { PoolChartType, PoolChartTypes } from './pool-chart-types'

const charts = [
  PoolChartType.Volume,
  PoolChartType.TVL,
  PoolChartType.Fees,
  PoolChartType.Depth,
]

const periods = [
  PoolChartPeriod.Day,
  PoolChartPeriod.Week,
  PoolChartPeriod.Month,
  PoolChartPeriod.Year,
  PoolChartPeriod.All,
]

interface PoolStatisticsChartsProps {
  pool: V3Pool | V4Pool
  depthChart: ReactNode
}

export function PoolStatisticsCharts({
  pool,
  depthChart,
}: PoolStatisticsChartsProps): ReactElement {
  const [chart, setChart] = useState<PoolChartType>(PoolChartType.Volume)
  const [period, setPeriod] = useState<PoolChartPeriod>(PoolChartPeriod.Month)

  return (
    <Card variant="outline" className="self-start overflow-hidden">
      <div className="px-6 pt-4 flex flex-wrap items-center justify-between gap-4">
        <PoolChartTypes
          charts={charts}
          selectedChart={chart}
          setChart={setChart}
        />
        {chart !== PoolChartType.Depth && (
          <PoolChartPeriods
            periods={periods}
            selectedPeriod={period}
            setPeriod={setPeriod}
          />
        )}
      </div>
      {chart === PoolChartType.Depth ? (
        depthChart
      ) : (
        <PoolChartGraph
          chart={chart}
          period={period}
          pool={pool}
          height={260}
        />
      )}
    </Card>
  )
}
