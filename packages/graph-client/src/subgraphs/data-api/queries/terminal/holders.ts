import type { ResultOf, VariablesOf } from 'gql.tada'
import { request } from 'src/lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

const query = graphql(`
  query TerminalHolders($input: TerminalTokenHoldersInput!) {
    terminal {
      tokenHolders(input: $input) {
        holderCount
        supply
        burned
        top10Balance
        streamCursor
        holders {
          endCursor
          hasMore
          nodes {
            holder
            balance
          }
        }
      }
    }
  }
`)

export type TerminalHolders = ResultOf<typeof query>['terminal']['tokenHolders']

export async function getTerminalHolders(
  variables: VariablesOf<typeof query>,
): Promise<TerminalHolders> {
  const result = await request({
    url: SUSHI_DATA_API_GRAPHQL_URL,
    document: query,
    variables,
    requestHeaders: SUSHI_REQUEST_HEADERS,
  })
  return result.terminal.tokenHolders
}
