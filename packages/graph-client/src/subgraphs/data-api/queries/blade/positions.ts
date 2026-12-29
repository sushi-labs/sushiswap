import { type RequestOptions, request } from 'src/lib/request.js'
import type { VariablesOf } from 'src/lib/types/variables.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'
import { BladePoolFragment, enhanceBladePool } from './pools.js'

export const BladePositionsQuery = graphql(
  `
  query BladePositions($user: EvmAddress!, $chainId: BladeChainId!) {
    bladePositions(user: $user, chainId: $chainId) {
      user
      stakedBalance
      unstakedBalance
      vestingBalance
      pool {
        ...BladePoolFragment
      }
    }
  }
`,
  [BladePoolFragment],
)

export type GetBladePositions = VariablesOf<typeof BladePositionsQuery>

export async function getBladePositions(
  variables: GetBladePositions,
  options?: RequestOptions,
) {
  const url = SUSHI_DATA_API_GRAPHQL_URL
  try {
    const result = await request(
      {
        url,
        document: BladePositionsQuery,
        variables,
        requestHeaders: SUSHI_REQUEST_HEADERS,
      },
      options,
    )
    if (result) {
      return result.bladePositions.map((position) => ({
        ...position,
        stakedBalance: BigInt(position.stakedBalance),
        unstakedBalance: BigInt(position.unstakedBalance),
        vestingBalance: BigInt(position.vestingBalance),
        pool: enhanceBladePool(position.pool, variables.chainId),
      }))
    }
  } catch (error) {
    console.error('getBladePositions error', error)
  }
  return []
}

export type BladePositions = Awaited<ReturnType<typeof getBladePositions>>
export type BladePosition = BladePositions[number]
