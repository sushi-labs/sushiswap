import type { ResultOf, VariablesOf } from 'gql.tada'
import { request } from 'src/lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

const query = graphql(`
  query TerminalMarket($pool: TerminalPoolKey!) {
    terminal {
      market(pool: $pool) {
        asOf
        streamCursor
        pool {
          quoteToken
          token1 {
            address
          }
        }
        price0Usd
        price1Usd
        marketCap0Usd
        marketCap1Usd
        tvlUsd
        windows {
          interval
          volumeUsd
          feesUsd
          unpricedCount
          tradeCount
          buyCount0
          buyVolume0Usd
        }
      }
    }
  }
`)

export type TerminalMarket = ResultOf<typeof query>['terminal']['market']

export async function getTerminalMarket(
  variables: VariablesOf<typeof query>,
): Promise<TerminalMarket> {
  const result = await request({
    url: SUSHI_DATA_API_GRAPHQL_URL,
    document: query,
    variables,
    requestHeaders: SUSHI_REQUEST_HEADERS,
  })
  return result.terminal.market
}
