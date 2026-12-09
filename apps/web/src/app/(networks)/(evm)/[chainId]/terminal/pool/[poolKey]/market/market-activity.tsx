'use client'
import { formatCount, formatSignedUsd, formatUsd } from '../../../_lib/format'
import { Signed } from '../../../_ui/signed'
import { Stat } from '../../../_ui/stat'
import { usePoolMarket } from '../pool-data-provider'

const WINDOW = { interval: 'FIVE_MINUTES', label: '5m' } as const

export function MarketActivity() {
  const { windows } = usePoolMarket()

  const stats = windows.find(({ interval }) => interval === WINDOW.interval)
  const activity = stats?.activity
  const buyShare =
    stats && stats.volumeUsd > 0 && activity
      ? (activity.buyVolumeUsd / stats.volumeUsd) * 100
      : 50

  return (
    <div className="flex flex-col gap-3">
      <dl className="grid grid-cols-[auto_1fr_1fr_auto] gap-3">
        <Stat label={`${WINDOW.label} vol`}>{formatUsd(stats?.volumeUsd)}</Stat>
        <Stat label="Buys" align="center">
          <span className="text-green">
            {activity
              ? `${formatCount(activity.buys)}/${formatUsd(activity.buyVolumeUsd)}`
              : '—'}
          </span>
        </Stat>
        <Stat label="Sells" align="center">
          <span className="text-red">
            {activity
              ? `${formatCount(activity.sells)}/${formatUsd(activity.sellVolumeUsd)}`
              : '—'}
          </span>
        </Stat>
        <Stat label="Net vol" align="end">
          <Signed value={activity?.netVolumeUsd}>
            {formatSignedUsd(activity?.netVolumeUsd)}
          </Signed>
        </Stat>
      </dl>
      <div
        className="flex h-1 gap-1 overflow-hidden rounded-full"
        role="img"
        aria-label={`${Math.round(buyShare)}% of ${WINDOW.label} volume is buys`}
      >
        <div
          className="rounded-full bg-green"
          style={{ width: `${buyShare}%` }}
        />
        <div className="flex-1 rounded-full bg-red" />
      </div>
      {stats && stats.unpricedCount > 0 ? (
        <p className="text-xs text-muted-foreground">
          {formatCount(stats.unpricedCount)} of {formatCount(stats.tradeCount)}{' '}
          trades lack a USD price and are left out of volume.
        </p>
      ) : null}
    </div>
  )
}
