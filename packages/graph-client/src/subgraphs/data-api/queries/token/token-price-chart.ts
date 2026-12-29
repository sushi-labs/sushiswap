import { type RequestOptions, request } from 'src/lib/request.js'
import type { VariablesOf } from 'src/lib/types/variables.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

export const TokenPriceChartQuery = graphql(
  `
  query TokenPriceChartQuery($chainId: SushiSwapChainId!, $address: EvmAddress!, $duration: ExploreTokenChartDuration!) {
    exploreTokenChart(
        chainId: $chainId
        address: $address
        duration: $duration
    ) {
        close
        low
        high
        open
        timestamp
    }
  }
`,
)

export type GetTokenPriceChart = VariablesOf<typeof TokenPriceChartQuery>

export async function getTokenPriceChart(
  variables: GetTokenPriceChart,
  options?: RequestOptions,
) {
  const url = SUSHI_DATA_API_GRAPHQL_URL
  try {
    const result = await request(
      {
        url,
        document: TokenPriceChartQuery,
        variables: {
          ...variables,
          address: variables.address.toLowerCase(),
        },
        requestHeaders: SUSHI_REQUEST_HEADERS,
      },
      options,
    )
    if (result.exploreTokenChart) {
      return result.exploreTokenChart
    }
  } catch (error) {
    console.error('getTokenPriceChart error', error)
  }
  return []
}

export type TokenPriceChart = Awaited<ReturnType<typeof getTokenPriceChart>>
