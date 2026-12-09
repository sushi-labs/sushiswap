import type { ResultOf, VariablesOf } from 'gql.tada'
import { request } from 'src/lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

const query = graphql(`
  query TerminalTokenSecurity($chainId: TerminalChainId!, $token: EvmAddress!) {
    terminal {
      tokenSecurity(chainId: $chainId, token: $token) {
        verified
        firstBuyers {
          count
          holding
        }
      }
    }
  }
`)

export type TerminalTokenSecurity = ResultOf<
  typeof query
>['terminal']['tokenSecurity']

export async function getTerminalTokenSecurity(
  variables: VariablesOf<typeof query>,
): Promise<TerminalTokenSecurity> {
  const result = await request({
    url: SUSHI_DATA_API_GRAPHQL_URL,
    document: query,
    variables,
    requestHeaders: SUSHI_REQUEST_HEADERS,
  })
  return result.terminal.tokenSecurity
}
