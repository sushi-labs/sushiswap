import type { ResultOf, VariablesOf } from 'gql.tada'
import { request } from '../../../../lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

const query = graphql(`
  query TerminalDiscoverPools($chainId: TerminalChainId!, $interval: TerminalMarketInterval!, $search: String, $launchPoolsOnly: Boolean, $after: String) {
    terminal {
      discoverPools(
        chainId: $chainId
        interval: $interval
        search: $search
        launchPoolsOnly: $launchPoolsOnly
        after: $after
        first: 25
      ) {
        endCursor
        hasMore
        nodes {
          pool {
            __typename
            key
            deployment
            dex
            quoteToken
            fee
            ... on TerminalUniswapV4Pool {
              hook { capabilities }
            }
            ... on TerminalPancakeSwapInfinityPool {
              hook { capabilities }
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
          buys
          holders
          sparkline
          priceChangePercent
          marketCapUsd
          volumeUsd
          tradeCount
          price0Usd
          price1Usd
          tvlUsd
        }
      }
    }
  }
`)

export type TerminalDiscoverPools = ResultOf<
  typeof query
>['terminal']['discoverPools']

export async function getTerminalDiscoverPools(
  variables: VariablesOf<typeof query>,
): Promise<TerminalDiscoverPools> {
  const result = await request({
    url: SUSHI_DATA_API_GRAPHQL_URL,
    document: query,
    variables,
    requestHeaders: SUSHI_REQUEST_HEADERS,
  })
  return result.terminal.discoverPools
}
