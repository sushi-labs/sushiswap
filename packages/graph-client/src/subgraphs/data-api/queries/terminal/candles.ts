import type { ResultOf, VariablesOf } from 'gql.tada'
import { request } from 'src/lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

const query = graphql(`
  query TerminalCandles($input: TerminalCandlesInput!) {
    terminal {
      candles(input: $input) {
        endCursor
        hasMore
        streamCursor
        context {
          baseToken
          quoteToken
        }
        nodes {
          timestamp
          open
          high
          low
          close
          volumeUsd
        }
      }
    }
  }
`)

export type TerminalCandles = ResultOf<typeof query>['terminal']['candles']

export async function getTerminalCandles(
  variables: VariablesOf<typeof query>,
): Promise<TerminalCandles> {
  const result = await request({
    url: SUSHI_DATA_API_GRAPHQL_URL,
    document: query,
    variables,
    requestHeaders: SUSHI_REQUEST_HEADERS,
  })
  return result.terminal.candles
}
