import type { ResultOf, VariablesOf } from 'gql.tada'
import { request } from 'src/lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

const query = graphql(`
  query TerminalTrades($input: TerminalTradesInput!) {
    terminal {
      trades(input: $input) {
        endCursor
        hasMore
        totalCount
        streamCursor
        nodes {
          blockNumber
          transactionHash
          logIndex
          timestamp
          transactionSender
          amount0
          amount1
          price0Usd
          price1Usd
          amountUsd
        }
      }
    }
  }
`)

export type TerminalTrades = ResultOf<typeof query>['terminal']['trades']

export async function getTerminalTrades(
  variables: VariablesOf<typeof query>,
): Promise<TerminalTrades> {
  const result = await request({
    url: SUSHI_DATA_API_GRAPHQL_URL,
    document: query,
    variables,
    requestHeaders: SUSHI_REQUEST_HEADERS,
  })
  return result.terminal.trades
}
