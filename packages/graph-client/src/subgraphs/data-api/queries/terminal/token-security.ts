import type { ResultOf, VariablesOf } from 'gql.tada'
import { request } from '../../../../lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

const query = graphql(`
  query TerminalTokenSecurity($chainId: TerminalChainId!, $address: EvmAddress!) {
    terminal {
      token(chainId: $chainId, address: $address) {
        security {
          verified
          honeypot {
            hookTrades {
              pool
              hook
              blockNumberAdvanced
              buy { succeeded poolFee extraCost filled gasSensitive }
              sell { succeeded poolFee extraCost filled gasSensitive }
            }
            status
            reasons
            buyTax
            sellTax
            transferTax
            holdersChecked
            holdersBlocked
            buyers
            sellers
            powers
            proxy
            rulesSource
            blockNumber
            checkedAt
            override
          }
          firstBuyers {
            count
            holding
          }
        }
      }
    }
  }
`)

type Token = ResultOf<typeof query>['terminal']['token']
type Variables = VariablesOf<typeof query>
export type TerminalTokenSecurity = NonNullable<Token>['security']

export async function getTerminalTokenSecurity({
  chainId,
  token,
}: {
  chainId: Variables['chainId']
  token: Variables['address']
}): Promise<TerminalTokenSecurity> {
  const result = await request({
    url: SUSHI_DATA_API_GRAPHQL_URL,
    document: query,
    variables: { chainId, address: token },
    requestHeaders: SUSHI_REQUEST_HEADERS,
  })

  return (
    result.terminal.token?.security ?? {
      verified: null,
      firstBuyers: null,
      honeypot: null,
    }
  )
}
