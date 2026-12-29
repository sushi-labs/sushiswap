import { type RequestOptions, request } from 'src/lib/request.js'
import type { ChainIdVariable } from 'src/lib/types/chain-id.js'
import type { VariablesOf } from 'src/lib/types/variables.js'
import type { ChainId } from 'sushi'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

export const TokenAnalysisQuery = graphql(
  `
  query TokenAnalysis($chainId: Int!, $address: EvmAddress!) {
    tokenAnalysis(chainId: $chainId, address: $address) {
      token {
        id
        chainId
        address
        name
        symbol
        decimals
      }
      isExisting
      isPending
      isPassingRequirements
      reasoning
      metrics {
        age
        volumeUSD24h
        marketcapUSD
        holders
      }
      requirements {
        minimumAge
        minimumVolumeUSD24h
        minimumMarketcapUSD
        minimumHolders
      }
      security {
        findings {
          check
          value
        }
      }
    }
  }
`,
)

export type GetTokenAnalysis = VariablesOf<typeof TokenAnalysisQuery> &
  ChainIdVariable<ChainId>

/**
 * NOTE: This is not intended to be used anywhere else other than the token listing page, do not replace this with goplusapi requests.
 * @param variables
 * @param options
 * @returns
 */
export async function getTokenAnalysis(
  variables: GetTokenAnalysis,
  options?: RequestOptions,
) {
  const url = SUSHI_DATA_API_GRAPHQL_URL

  const result = await request(
    {
      url,
      document: TokenAnalysisQuery,
      variables,
      requestHeaders: SUSHI_REQUEST_HEADERS,
    },
    options,
  )

  if (result) {
    return result.tokenAnalysis
  }

  throw new Error('No token analysis found')
}

export type TokenAnalysis = Awaited<ReturnType<typeof getTokenAnalysis>>
