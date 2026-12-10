import type { ResultOf, VariablesOf } from 'gql.tada'
import { request } from '../../../../lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

const query = graphql(`
  query TerminalHolders($chainId: TerminalChainId!, $address: EvmAddress!, $first: Int, $after: String) {
    terminal {
      token(chainId: $chainId, address: $address) {
        holders(first: $first, after: $after) {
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
  }
`)

type Token = ResultOf<typeof query>['terminal']['token']
type Variables = VariablesOf<typeof query>
export type TerminalHolders = NonNullable<Token>['holders']

export async function getTerminalHolders({
  input: { token, ...input },
}: {
  input: Omit<Variables, 'address'> & { token: Variables['address'] }
}): Promise<TerminalHolders> {
  const result = await request({
    url: SUSHI_DATA_API_GRAPHQL_URL,
    document: query,
    variables: { ...input, address: token },
    requestHeaders: SUSHI_REQUEST_HEADERS,
  })
  return result.terminal.token?.holders ?? null
}
