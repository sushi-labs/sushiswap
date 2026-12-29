import { type RequestOptions, request } from 'src/lib/request.js'
import type { VariablesOf } from 'src/lib/types/variables.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

export const PerpsPointsHistoryQuery = graphql(
  `
    query PerpsPointsHistory($address: EvmAddress!, $from: String, $to: String, $season: PerpsPointsSeason!) {
      perps {
        pointsHistory(address: $address, from: $from, to: $to, season: $season) {
          date
          points
        }
      }
    }
  `,
)

export type GetPerpsPointsHistory = VariablesOf<typeof PerpsPointsHistoryQuery>

export async function getPerpsPointsHistory(
  variables: GetPerpsPointsHistory,
  options?: RequestOptions,
) {
  const url = SUSHI_DATA_API_GRAPHQL_URL

  const result = await request(
    {
      url,
      document: PerpsPointsHistoryQuery,
      variables,
      requestHeaders: SUSHI_REQUEST_HEADERS,
    },
    options,
  )

  if (result) {
    return result.perps.pointsHistory
  }

  throw new Error('No perps points history')
}

export type PerpsPointsHistory = Awaited<
  ReturnType<typeof getPerpsPointsHistory>
>
export type PerpsPointsPoint = PerpsPointsHistory[number]
