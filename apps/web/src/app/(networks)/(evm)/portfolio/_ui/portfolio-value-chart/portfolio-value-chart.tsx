'use client'

import {
  type GetPortfolioValueHistory,
  getPortfolioValueHistory,
} from '@sushiswap/graph-client/data-api'
import {
  Card,
  classNames,
  SkeletonBox,
  Toggle,
  ToggleGroup,
} from '@sushiswap/ui'
import { useQuery } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { useFiatCurrency } from 'src/lib/fiat-currency/fiat-currency-context'
import { PortfolioValuePlot } from './portfolio-value-plot'

const PERIODS = [
  { range: 'DAY', label: '1D', changeLabel: 'past 24h', dateFormat: 'HH:mm' },
  { range: 'WEEK', label: '1W', changeLabel: 'past week', dateFormat: 'EEE' },
  {
    range: 'MONTH',
    label: '1M',
    changeLabel: 'past month',
    dateFormat: 'MMM d',
  },
  {
    range: 'YEAR',
    label: '1Y',
    changeLabel: 'past year',
    dateFormat: 'MMM yy',
  },
  { range: 'ALL', label: 'All', changeLabel: 'all time', dateFormat: 'MMM yy' },
] as const satisfies readonly {
  range: GetPortfolioValueHistory['range']
  label: string
  changeLabel: string
  dateFormat: string
}[]

type PortfolioPeriod = (typeof PERIODS)[number]

const percentFormatter = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function PortfolioValueChart({
  wallets,
}: {
  wallets: GetPortfolioValueHistory['wallets']
}): ReactElement {
  const { formatFiat } = useFiatCurrency()
  const [period, setPeriod] = useState<PortfolioPeriod>(PERIODS[0])
  const hasWallet = Boolean(
    wallets.evmAddress || wallets.svmAddress || wallets.stellarAddress,
  )
  const { data, isLoading, isError } = useQuery({
    queryKey: ['portfolio-value-history', wallets, period.range],
    queryFn: () => getPortfolioValueHistory({ wallets, range: period.range }),
    enabled: hasWallet,
  })

  const total = data?.totalUSD
  const change = data?.changeUSD
  const percent = data?.percentChangeUSD

  return (
    <Card
      variant="outline"
      className="min-w-0 p-3.5 sm:p-6"
      aria-busy={isLoading}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h2 className="text-xs text-muted-foreground sm:text-sm">
          Portfolio value
        </h2>
        <ToggleGroup
          variant="ghost"
          role="group"
          aria-label="Portfolio value time range"
          className="!gap-0"
        >
          {PERIODS.map((option) => (
            <Toggle
              key={option.range}
              variant="ghost"
              type="button"
              size="xs"
              className="!px-2 sm:!px-3"
              pressed={period.range === option.range}
              disabled={!hasWallet}
              onClick={() => setPeriod(option)}
            >
              {option.label}
            </Toggle>
          ))}
        </ToggleGroup>
      </div>
      {isLoading ? (
        <div className="flex flex-col gap-2 py-1" aria-hidden="true">
          <SkeletonBox className="h-8 w-40 sm:h-11" />
          <SkeletonBox className="h-4 w-28" />
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <p className="break-words text-3xl font-medium leading-none tracking-tight text-primary sm:text-[42px]">
            {formatFiat(total)}
          </p>
          {change != null && (
            <p
              className={classNames(
                'text-xs sm:text-sm',
                change > 0 && 'text-green',
                change < 0 && 'text-red',
                change === 0 && 'text-muted-foreground',
              )}
            >
              {change > 0 ? '+' : ''}
              {formatFiat(change)}
              {percent == null
                ? ''
                : ` (${percentFormatter.format(percent / 100)})`}{' '}
              {period.changeLabel}
            </p>
          )}
        </div>
      )}
      <div className="mt-2 h-[150px] sm:mt-3 sm:h-40">
        {isLoading ? (
          <div
            className="h-full"
            role="status"
            aria-label="Loading portfolio value"
          >
            <SkeletonBox className="h-full w-full" />
          </div>
        ) : data?.points.length ? (
          <PortfolioValuePlot
            points={data.points}
            dateFormat={period.dateFormat}
          />
        ) : (
          <p className="grid h-full place-items-center text-center text-sm text-muted-foreground">
            {!hasWallet
              ? 'Connect a wallet to see its portfolio value.'
              : isError
                ? 'Unable to load portfolio value history.'
                : 'No portfolio value history for this range.'}
          </p>
        )}
      </div>
    </Card>
  )
}
