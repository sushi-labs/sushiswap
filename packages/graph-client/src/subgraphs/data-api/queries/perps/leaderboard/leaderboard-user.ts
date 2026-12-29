import { type RequestOptions, request } from 'src/lib/request.js'
import type { VariablesOf } from 'src/lib/types/variables.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../../data-api-host.js'
import { graphql } from '../../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../../request-headers.js'

export const PerpsLeaderboardUserQuery = graphql(
  `
   query LeaderboardUser($address: EvmAddress!, $timeframe: PerpsLeaderboardTimeframe!, $season: PerpsPointsSeason!) {
    perps {
      leaderboardUser(address: $address, timeframe: $timeframe, season: $season) {
        volumeUsd
        seasonPoints
        seasonVolumeUsd
        rank
        points
        pnl
        address
        timeframe
      }
    }
  }
  `,
)

export type GetPerpsLeaderboardUser = VariablesOf<
  typeof PerpsLeaderboardUserQuery
>

export async function getPerpsLeaderboardUser(
  variables: GetPerpsLeaderboardUser,
  options?: RequestOptions,
) {
  const url = SUSHI_DATA_API_GRAPHQL_URL

  const result = await request(
    {
      url,
      document: PerpsLeaderboardUserQuery,
      variables,
      requestHeaders: SUSHI_REQUEST_HEADERS,
    },
    options,
  )

  if (result) {
    return result.perps.leaderboardUser
  }

  throw new Error('No perps leaderboard')
}

export type PerpsLeaderboardUser = Awaited<
  ReturnType<typeof getPerpsLeaderboardUser>
>
