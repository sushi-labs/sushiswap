import { Card, SkeletonBox } from '@sushiswap/ui'
import { SectionCard } from '../../_ui/section-card'
import { Stat } from '../../_ui/stat'
import { PoolHeaderLayout } from './market/pool-header-layout'
import { TradesSkeleton } from './trades/live-trades'

function Bar({ width }: { width: number }) {
  return <SkeletonBox className="my-1 h-3 max-w-full" style={{ width }} />
}

export function HeaderSkeleton() {
  return (
    <PoolHeaderLayout
      identity={
        <div className="flex items-center gap-3">
          <SkeletonBox className="size-10 shrink-0" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex h-7 items-center gap-2">
              <Bar width={56} />
              <Bar width={42} />
            </div>
            <div className="flex items-center gap-2">
              <SkeletonBox className="h-5 w-[73px] shrink-0 !rounded-full" />
              <SkeletonBox className="h-5 w-11 shrink-0 !rounded-full" />
              <Bar width={112} />
            </div>
          </div>
        </div>
      }
      marketCap={
        <div className="flex h-7 items-center">
          <Bar width={89} />
        </div>
      }
      price={<Bar width={72} />}
      liquidity={<Bar width={53} />}
      fees={<Bar width={61} />}
    />
  )
}

export function ChartSkeleton() {
  return (
    <Card className="flex h-[480px] flex-col overflow-hidden">
      <div className="flex h-[38px] items-center gap-3 border-b border-accent px-2">
        <Bar width={64} />
        <Bar width={36} />
        <Bar width={64} />
      </div>
      <div className="flex flex-1 gap-1 pb-1">
        <div className="flex w-[52px] flex-col items-center gap-4 border-r border-accent py-3">
          {Array.from({ length: 8 }, (_, i) => (
            <SkeletonBox key={i} className="size-5" />
          ))}
        </div>
        <SkeletonBox className="flex-1" />
      </div>
    </Card>
  )
}

export function StatsSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <dl className="grid grid-cols-[auto_1fr_1fr_auto] gap-3">
        {['5m vol', 'Buys', 'Sells', 'Net vol'].map((label, i) => (
          <Stat
            key={label}
            label={label}
            align={i === 0 ? 'start' : i === 3 ? 'end' : 'center'}
          >
            <Bar width={52} />
          </Stat>
        ))}
      </dl>
      <SkeletonBox className="h-1" />
    </div>
  )
}

export function TicketSkeleton() {
  return (
    <div
      aria-label="Loading order form"
      aria-busy="true"
      className="flex flex-col gap-3"
    >
      <div className="flex items-center gap-2">
        <div className="grid h-11 flex-1 grid-cols-2 gap-1 rounded-full bg-muted p-1">
          <SkeletonBox className="!rounded-full" />
          <SkeletonBox className="!rounded-full" />
        </div>
        <SkeletonBox className="h-9 w-[42px] !rounded-full" />
      </div>
      <div className="flex h-[37px] items-center gap-4 border-b border-accent">
        {['Market', 'Limit', 'DCA', 'Adv'].map((label) => (
          <span key={label} className="text-sm text-muted-foreground">
            {label}
          </span>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border border-accent">
        <div className="flex h-[54px] items-center justify-between px-4 text-sm">
          Amount <Bar width={64} />
        </div>
        <div className="grid h-10 grid-cols-4 divide-x divide-accent">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="grid place-items-center">
              <Bar width={24} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        <SkeletonBox className="h-5 w-28" />
        <SkeletonBox className="h-11 !rounded-full" />
        <SkeletonBox className="h-5 w-20" />
      </div>
    </div>
  )
}

export function InsightsSkeleton() {
  return (
    <SectionCard title="Token insights">
      <dl className="grid grid-cols-3 gap-3">
        {[
          'Top 10',
          'Holders',
          'Burned',
          'Snipers',
          'Verified',
          'Security scan',
        ].map((label) => (
          <Stat key={label} label={label} align="center">
            <Bar width={56} />
          </Stat>
        ))}
      </dl>
    </SectionCard>
  )
}

export function InfoSkeleton() {
  return (
    <SectionCard title="Basic info">
      <dl className="flex flex-col divide-y divide-accent text-sm">
        {[
          'Network',
          'Total supply',
          'Venue',
          'Pool fee',
          'Quote token',
          'Token address',
        ].map((label) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd>
              <Bar width={80} />
            </dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  )
}

export function ActivitySkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="flex h-[46px] items-center gap-4 border-b border-accent px-4 text-sm">
        Trades <span className="text-muted-foreground">Holders</span>
      </div>
      <TradesSkeleton />
      <div className="flex justify-center border-t border-accent py-3">
        <SkeletonBox className="h-[26px] w-28 !rounded-full" />
      </div>
    </Card>
  )
}
