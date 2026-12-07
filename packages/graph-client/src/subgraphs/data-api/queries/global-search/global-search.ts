import type { ResultOf, VariablesOf } from 'gql.tada'
import { type RequestOptions, request } from 'src/lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

export const GLOBAL_SEARCH_MAX_RESULTS = 20

export const GlobalSearchQuery = graphql(`
  query GlobalSearch(
    $query: String! = ""
    $chainIds: [ChainId!]
    $type: GlobalSearchType! = ALL
    $first: Int! = 6
  ) {
    globalSearch(query: $query, chainIds: $chainIds, type: $type, first: $first) {
      tokens {
        id
        chainId
        address
        name
        symbol
        decimals
        approvalStatus
        logoUrl
      }
      pools {
        id
        chainId
        identifier
        name
        protocol
        token0 {
          chainId
          address
          name
          symbol
          decimals
        }
        token1 {
          chainId
          address
          name
          symbol
          decimals
        }
      }
    }
  }
`)

export type GetGlobalSearch = VariablesOf<typeof GlobalSearchQuery>
export type GlobalSearchType = NonNullable<GetGlobalSearch['type']>
export type GlobalSearchResult = ResultOf<
  typeof GlobalSearchQuery
>['globalSearch']
export type GlobalSearchToken = GlobalSearchResult['tokens'][number]
export type GlobalSearchPool = GlobalSearchResult['pools'][number]

export async function getGlobalSearch(
  variables: GetGlobalSearch = {},
  options?: RequestOptions & { signal?: AbortSignal },
): Promise<GlobalSearchResult> {
  const result = await request(
    {
      url: SUSHI_DATA_API_GRAPHQL_URL,
      document: GlobalSearchQuery,
      variables,
      requestHeaders: SUSHI_REQUEST_HEADERS,
      signal: options?.signal,
    },
    options,
  )

  return result.globalSearch
}
