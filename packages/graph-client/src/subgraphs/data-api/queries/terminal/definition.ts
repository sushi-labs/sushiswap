import type { ResultOf, VariablesOf } from 'gql.tada'
import { request } from 'src/lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

const query = graphql(`
  query TerminalDefinition($key: TerminalPoolKey!) {
    terminal {
      pool(key: $key) {
        __typename
        key
        chainId
        dex
        deployment
        quoteToken
        ... on TerminalUniswapV3Pool {
          address
        }
        ... on TerminalUniswapV4Pool {
          manager
          protocolPoolId
          tickSpacing
          hooks
        }
        ... on TerminalPancakeSwapInfinityPool {
          manager
          protocolPoolId
          tickSpacing
          hooks
          parameters
        }
        fee {
          ... on TerminalStaticFee {
            rate
          }
          ... on TerminalDynamicFee {
            baseRate
          }
        }
        token0 {
          address
          name
          symbol
          decimals
        }
        token1 {
          address
          name
          symbol
          decimals
        }
      }
    }
  }
`)

export type TerminalDefinition = ResultOf<typeof query>['terminal']['pool']

export async function getTerminalDefinition(
  variables: VariablesOf<typeof query>,
): Promise<TerminalDefinition> {
  const result = await request({
    url: SUSHI_DATA_API_GRAPHQL_URL,
    document: query,
    variables,
    requestHeaders: SUSHI_REQUEST_HEADERS,
  })
  return result.terminal.pool
}
