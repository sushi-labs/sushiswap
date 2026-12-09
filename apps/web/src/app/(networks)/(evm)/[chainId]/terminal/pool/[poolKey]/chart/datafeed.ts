import {
  getTerminalCandles,
  type TerminalCandles,
  type TerminalPoolKey,
} from '@sushiswap/graph-client/data-api'
import type {
  Bar,
  IBasicDataFeed,
  ResolutionString,
} from 'public/trading-view/charting_library/charting_library'
import { followTerminalStream } from '../../../_lib/stream'

const resolutions = {
  '1S': 'ONE_SECOND',
  '1': 'ONE_MINUTE',
  '5': 'FIVE_MINUTES',
  '15': 'FIFTEEN_MINUTES',
  '60': 'ONE_HOUR',
  '240': 'FOUR_HOURS',
  '1D': 'ONE_DAY',
} as const

const supported = Object.keys(resolutions) as ResolutionString[]

function interval(key: string) {
  if (!(key in resolutions)) throw new Error('Unsupported interval')
  return resolutions[key as keyof typeof resolutions]
}
function bar(row: TerminalCandles['nodes'][number]): Bar {
  return { ...row, time: row.timestamp * 1000, volume: row.volumeUsd }
}
/** Price-axis precision that keeps about five significant digits of `price`. */
function priceScale(price: number | undefined): number {
  if (!price || !Number.isFinite(price) || price <= 0) return 100_000_000
  const decimals = 4 - Math.floor(Math.log10(price))
  return 10 ** Math.min(12, Math.max(2, decimals))
}

/**
 * `snapshots` holds each subscribed resolution's newest page and cursor. The
 * caller owns it so a rebuilt chart resumes from it instead of from `initial`.
 */
export function terminalDatafeed(
  pool: TerminalPoolKey,
  symbol: string,
  resolution: ResolutionString,
  initial: TerminalCandles,
  snapshots: Map<string, TerminalCandles>,
  resetChart: () => void,
  status: (connected: boolean) => void,
  changeContext: (resolution: ResolutionString, page: TerminalCandles) => void,
) {
  if (!snapshots.has(resolution)) snapshots.set(resolution, initial)
  const subscriptions = new Map<
    string,
    { resolution: string; stop: () => void }
  >()
  const feed: IBasicDataFeed = {
    onReady(callback) {
      setTimeout(() => callback({ supported_resolutions: supported }))
    },
    searchSymbols(_input, _exchange, _type, callback) {
      callback([])
    },
    resolveSymbol(_name, success) {
      setTimeout(() =>
        success({
          ticker: pool,
          name: `${symbol} / USD`,
          description: `${symbol} / USD`,
          type: 'crypto',
          exchange: 'Sushi Terminal',
          listed_exchange: 'Sushi Terminal',
          session: '24x7',
          timezone: 'Etc/UTC',
          minmov: 1,
          pricescale: priceScale(initial.nodes[0]?.close),
          has_intraday: true,
          has_seconds: true,
          seconds_multipliers: ['1'],
          has_daily: true,
          supported_resolutions: supported,
          format: 'price',
        }),
      )
    },
    async getBars(_symbol, resolution, range, success, error) {
      try {
        const input = {
          pool,
          interval: interval(resolution),
          first: Math.min(2000, Math.max(1, range.countBack)),
        }
        const page = range.firstDataRequest
          ? (snapshots.get(resolution) ?? (await getTerminalCandles({ input })))
          : await getTerminalCandles({ input: { ...input, to: range.to } })
        if (range.firstDataRequest) snapshots.set(resolution, page)
        success(page.nodes.map(bar).reverse(), {
          noData: page.nodes.length === 0,
        })
      } catch (e) {
        error(String(e))
      }
    },
    subscribeBars(_symbol, resolution, publish, id, clear) {
      const snapshot = snapshots.get(resolution)
      if (!snapshot) return
      let newest = snapshot.nodes[0]?.timestamp ?? 0
      function reload() {
        clear()
        resetChart()
      }
      subscriptions.get(id)?.stop()
      subscriptions.set(id, {
        resolution,
        stop: followTerminalStream({
          kind: 'candle',
          input: { pool, interval: interval(resolution), first: 400 },
          initial: snapshot,
          replace: (page) => {
            if (
              page.context.baseToken.toLowerCase() !==
              initial.context.baseToken.toLowerCase()
            ) {
              changeContext(resolution, page)
              return
            }
            snapshots.set(resolution, page)
            newest = page.nodes[0]?.timestamp ?? 0
            reload()
          },
          status,
          update: (data) => {
            const current = snapshots.get(resolution)!
            const rows = new Map(
              current.nodes.map((row) => [row.timestamp, row]),
            )
            for (const key of data.deleted) rows.delete(key)
            for (const row of data.candles) rows.set(row.timestamp, row)
            snapshots.set(resolution, {
              ...current,
              nodes: [...rows.values()]
                .sort((a, b) => b.timestamp - a.timestamp)
                .slice(0, 400),
              streamCursor: data.streamCursor,
            })
            if (
              data.deleted.length ||
              data.candles.some((row) => row.timestamp < newest)
            ) {
              newest = snapshots.get(resolution)?.nodes[0]?.timestamp ?? 0
              reload()
              return
            }
            for (const row of data.candles.sort(
              (a, b) => a.timestamp - b.timestamp,
            )) {
              newest = row.timestamp
              publish(bar(row))
            }
          },
        }),
      })
    },
    unsubscribeBars(id) {
      const subscription = subscriptions.get(id)
      subscriptions.delete(id)
      if (!subscription) return
      subscription.stop()
      // Nothing keeps it current now; a later request reads a fresh page.
      snapshots.delete(subscription.resolution)
    },
  }
  return {
    feed,
    close() {
      // Leaves snapshots, so the next feed resumes from their cursors.
      for (const { stop } of subscriptions.values()) stop()
      subscriptions.clear()
    },
  }
}
