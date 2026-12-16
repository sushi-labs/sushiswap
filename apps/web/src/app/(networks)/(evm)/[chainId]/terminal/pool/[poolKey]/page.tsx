import { ArrowLeftIcon } from '@heroicons/react/20/solid'
import {
  getTerminalCandles,
  getTerminalMarket,
  getTerminalTrades,
  isTerminalChainId,
  type TerminalPoolKey,
} from '@sushiswap/graph-client/data-api'
import { Card, LinkInternal } from '@sushiswap/ui'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { getEvmChainById } from 'sushi/evm'
import { Activity } from './activity'
import { PriceChart } from './chart/price-chart'
import { getDefinition, validatedKey } from './definition'
import { HolderInsights } from './holders/holder-insights'
import { HookInsights } from './hook/hook-insights'
import { BasicInfo } from './market/basic-info'
import { MarketActivity } from './market/market-activity'
import { PoolHeader } from './market/pool-header'
import { PoolDataProvider } from './pool-data-provider'
import {
  ActivitySkeleton,
  ChartSkeleton,
  HeaderSkeleton,
  InfoSkeleton,
  InsightsSkeleton,
  StatsSkeleton,
  TicketSkeleton,
} from './pool-skeletons'
import { PoolSwapTicket } from './swap/swap-ticket'

type Props = {
  params: Promise<{ chainId: string; poolKey: string }>
  searchParams: Promise<{ tab?: string; buy?: string }>
}

async function Chart({
  definition,
  pool,
  candles,
}: {
  definition: Awaited<ReturnType<typeof getDefinition>>
  pool: TerminalPoolKey
  candles: ReturnType<typeof getTerminalCandles>
}) {
  return (
    <PriceChart
      pool={pool}
      initial={await candles}
      key={pool}
      definition={definition}
    />
  )
}

async function Ticket({ searchParams }: Pick<Props, 'searchParams'>) {
  const search = await searchParams
  return (
    <PoolSwapTicket initialAmount={search.buy === '1' ? '0.1' : undefined} />
  )
}

async function Detail({ params, searchParams }: Props) {
  const { chainId: chainIdParam, poolKey } = await params

  const chainId = Number(chainIdParam)
  if (!isTerminalChainId(chainId)) return notFound()

  const pool = validatedKey(chainId, poolKey)
  const candles = getTerminalCandles({
    input: { pool, interval: 'FIVE_MINUTES', first: 400 },
  })

  // The chart awaits this promise separately from the page data.
  void candles.catch(() => {})
  const [definition, initialMarket, initialTrades] = await Promise.all([
    getDefinition(pool),
    getTerminalMarket({ pool }),
    getTerminalTrades({ input: { pool } }),
  ])

  return (
    <PoolDataProvider
      key={pool}
      chainId={chainId}
      definition={definition}
      initialMarket={initialMarket}
      initialTrades={initialTrades}
    >
      <PoolLayout
        root={`/${getEvmChainById(chainId).key}/terminal`}
        header={<PoolHeader />}
        chart={<Chart definition={definition} pool={pool} candles={candles} />}
        stats={<MarketActivity />}
        ticket={<Ticket searchParams={searchParams} />}
        insights={
          <>
            {'hook' in definition && definition.hook && (
              <HookInsights hook={definition.hook} />
            )}
            <HolderInsights />
          </>
        }
        info={<BasicInfo />}
        activity={<Activity />}
      />
    </PoolDataProvider>
  )
}

function panel(content: React.ReactNode, fallback: React.ReactNode) {
  return content ? <Suspense fallback={fallback}>{content}</Suspense> : fallback
}

function PoolLayout({
  root,
  header,
  chart,
  stats,
  ticket,
  insights,
  info,
  activity,
}: { root?: string } & Partial<
  Record<
    'header' | 'chart' | 'stats' | 'ticket' | 'insights' | 'info' | 'activity',
    React.ReactNode
  >
>) {
  const backLabel = (
    <>
      <ArrowLeftIcon aria-hidden="true" className="size-4" />
      Back to Discover
    </>
  )
  const backStyle =
    'inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground'
  return (
    <div className="flex flex-col gap-4">
      {root ? (
        <LinkInternal
          href={root}
          className={backStyle + ' transition-colors hover:text-primary'}
        >
          {backLabel}
        </LinkInternal>
      ) : (
        <span className={backStyle}>{backLabel}</span>
      )}
      {/* Mobile stacks the trade sidebar between the chart and the tape. */}
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_420px] lg:grid-rows-[auto_auto_1fr]">
        {panel(header, <HeaderSkeleton />)}
        {panel(chart, <ChartSkeleton />)}
        <aside className="flex flex-col gap-3 lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <Card className="flex flex-col gap-2 !rounded-[22px] px-4 py-3">
            {panel(stats, <StatsSkeleton />)}
            <div className="-mx-4 border-t border-accent" />
            {panel(ticket, <TicketSkeleton />)}
          </Card>
          {panel(insights, <InsightsSkeleton />)}
          {panel(info, <InfoSkeleton />)}
        </aside>
        <div className="min-w-0 lg:col-start-1">
          {panel(activity, <ActivitySkeleton />)}
        </div>
      </div>
    </div>
  )
}

export default function PoolPage(props: Props) {
  return (
    <Suspense fallback={<PoolLayout />}>
      <Detail {...props} />
    </Suspense>
  )
}
