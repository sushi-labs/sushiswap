import type { VariablesOf } from 'gql.tada'

import { type RequestOptions, request } from 'src/lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

export const AnalyticsDayBucketsQuery = graphql(
  `
  query SushiDayBuckets($chainId: SushiSwapChainId!) {
  sushiDayBuckets(chainId: $chainId) {
    v2 {
      id
      date
      volumeUSD
      liquidityUSD

    }
    v3 {
      id
      date
      volumeUSD
      liquidityUSD
    }
    v4 {
      id
      date
      volumeUSD
      liquidityUSD
    }
    blade {
      id
      date
      volumeUSD
      liquidityUSD
    }
  }
}
`,
)

export type GetAnalyticsDayBuckets = VariablesOf<
  typeof AnalyticsDayBucketsQuery
>

export async function getAnalyticsDayBuckets(
  variables: GetAnalyticsDayBuckets,
  options?: RequestOptions,
) {
  const url = SUSHI_DATA_API_GRAPHQL_URL
  try {
    const result = await request(
      {
        url,
        document: AnalyticsDayBucketsQuery,
        variables,
        requestHeaders: SUSHI_REQUEST_HEADERS,
      },
      options,
    )
    if (result) {
      // Filter to only keep last 6 months of data
      const sixMonthsAgo = new Date()
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
      const sixMonthsAgoTimestamp = Math.floor(sixMonthsAgo.getTime() / 1000)
      const { v2, v3, v4, blade } = result.sushiDayBuckets

      function isRecentBucket(bucket: { date: number }): boolean {
        return bucket.date >= sixMonthsAgoTimestamp
      }

      return {
        v2: v2.filter(isRecentBucket),
        v3: v3.filter(isRecentBucket),
        v4: v4?.filter(isRecentBucket) ?? [],
        blade: blade?.filter(isRecentBucket) ?? [],
      }
    }
  } catch {
    // TODO: handle error, probably return {data, error}? or message
  }
  return {
    v2: [],
    v3: [],
    v4: [],
    blade: [],
  }
}

export type AnalyticsDayBuckets = Awaited<
  ReturnType<typeof getAnalyticsDayBuckets>
>
