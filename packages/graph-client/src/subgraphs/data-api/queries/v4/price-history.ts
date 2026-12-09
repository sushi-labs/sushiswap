import type { ResultOf, VariablesOf } from 'gql.tada'
import { type RequestOptions, request } from 'src/lib/request.js'
import { SUSHISWAP_V4_CL_POOL_MANAGER } from 'sushi/evm'
import type { Hex } from 'viem'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'
import type { SushiSwapV4ChainId } from '../../types/SushiSwapV4ChainId.js'

const V4CandlesQuery = graphql(`
  query V4PoolPriceHistory(
    $pool: TerminalPoolKey!
    $interval: TerminalCandleInterval!
    $from: Int
    $to: Int!
    $after: String
    $includeOpening: Boolean!
  ) {
    terminal {
      candles(input: {
        pool: $pool
        denomination: TOKEN1
        interval: $interval
        from: $from
        to: $to
        first: 500
        after: $after
      }) {
        nodes {
          timestamp
          close
        }
        endCursor
        hasMore
      }
      opening: candles(input: {
        pool: $pool
        denomination: TOKEN1
        interval: $interval
        to: $from
        first: 1
      }) @include(if: $includeOpening) {
        nodes {
          close
        }
      }
    }
  }
`)

const DAY = 86_400
const periods = {
  '1D': { duration: DAY, interval: 'FIFTEEN_MINUTES', seconds: 900 },
  '1W': { duration: 7 * DAY, interval: 'ONE_HOUR', seconds: 3600 },
  '1M': { duration: 30 * DAY, interval: 'FOUR_HOURS', seconds: 14_400 },
  '1Y': { duration: 365 * DAY, interval: 'ONE_DAY', seconds: DAY },
  ALL: { duration: null, interval: 'ONE_DAY', seconds: DAY },
} satisfies Record<
  string,
  {
    duration: number | null
    interval: VariablesOf<typeof V4CandlesQuery>['interval']
    seconds: number
  }
>

export type V4PoolPricePeriod = keyof typeof periods

export interface V4PoolPricePoint {
  /** Unix seconds. */
  timestamp: number
  /** Token1 per token0, in whole-token units. */
  price: number
}

interface V4PoolPriceHistoryInput {
  chainId: SushiSwapV4ChainId
  poolId: Hex
  period: V4PoolPricePeriod
}

type V4CandlesPage = ResultOf<typeof V4CandlesQuery>['terminal']
type V4Candle = V4CandlesPage['candles']['nodes'][number]

function toPricePoints(
  candles: V4Candle[],
  opening: V4PoolPricePoint | undefined,
  seconds: number,
  now: number,
): V4PoolPricePoint[] {
  const points: V4PoolPricePoint[] = opening ? [opening] : []
  for (const { timestamp: bucketStart, close } of candles.reverse()) {
    if (!Number.isFinite(close) || close <= 0) continue

    // Keep the previous price through any empty buckets, then plot this close.
    const timestamp = Math.min(bucketStart + seconds, now)
    const previous = points.at(-1)
    if (
      previous &&
      previous.timestamp < bucketStart &&
      bucketStart < timestamp
    ) {
      points.push({ timestamp: bucketStart, price: previous.price })
    }
    if (previous?.timestamp === timestamp) points.pop()
    points.push({ timestamp, price: close })
  }
  return points
}

export async function getV4PoolPriceHistory(
  { chainId, poolId, period }: V4PoolPriceHistoryInput,
  options?: RequestOptions & { signal?: AbortSignal },
): Promise<V4PoolPricePoint[]> {
  const pool = `${chainId}:${SUSHISWAP_V4_CL_POOL_MANAGER[chainId]}:${poolId.toLowerCase()}`
  const { duration, interval, seconds } = periods[period]
  const now = Math.floor(Date.now() / 1000)
  const start = duration === null ? null : now - duration
  const from = start === null ? null : Math.floor(start / seconds) * seconds
  const seenCursors = new Set<string>()
  const candles: V4Candle[] = []
  let opening: V4PoolPricePoint | undefined
  let after: string | null = null

  while (true) {
    const result: ResultOf<typeof V4CandlesQuery> = await request(
      {
        url: SUSHI_DATA_API_GRAPHQL_URL,
        document: V4CandlesQuery,
        variables: {
          pool,
          interval,
          from,
          to: now + 1,
          after,
          includeOpening: start !== null && after === null,
        },
        requestHeaders: SUSHI_REQUEST_HEADERS,
        signal: options?.signal,
      },
      options,
    )
    const terminal = result.terminal
    candles.push(...terminal.candles.nodes)
    const openingPrice = terminal.opening?.nodes[0]?.close
    if (
      start !== null &&
      openingPrice &&
      Number.isFinite(openingPrice) &&
      openingPrice > 0
    ) {
      opening = { timestamp: start, price: openingPrice }
    }
    if (!terminal.candles.hasMore) {
      return toPricePoints(candles, opening, seconds, now)
    }
    const cursor = terminal.candles.endCursor
    if (!cursor || seenCursors.has(cursor)) {
      throw new Error('Invalid V4 price history cursor')
    }
    after = cursor
    seenCursors.add(cursor)
  }
}
