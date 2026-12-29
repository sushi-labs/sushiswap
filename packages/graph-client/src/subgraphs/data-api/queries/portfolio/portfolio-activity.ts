import type { ResultOf } from 'gql.tada'
import { type RequestOptions, request } from 'src/lib/request.js'
import type { VariablesOf } from 'src/lib/types/variables.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'

const PortfolioActivityTokenFragment = graphql(`
  fragment PortfolioActivityTokenFragment on PortfolioActivityToken @_unmask {
    address
    symbol
    amount
    decimals
  }
`)

export const PortfolioActivityQuery = graphql(
  `
    query PortfolioActivity(
      $wallets: PortfolioWalletsInput!
      $first: Int!
      $after: String
    ) {
      portfolioActivity(wallets: $wallets, first: $first, after: $after) {
        events {
          id
          fromChainId
          toChainId
          fromTxHash
          toTxHash
          timestamp
          action
          sends {
            ...PortfolioActivityTokenFragment
          }
          receives {
            ...PortfolioActivityTokenFragment
          }
          valueUSD
          vaultId
          pair
        }
        pageInfo {
          endCursor
          hasNextPage
        }
      }
    }
  `,
  [PortfolioActivityTokenFragment],
)

export type GetPortfolioActivity = VariablesOf<typeof PortfolioActivityQuery>
export type PortfolioActivity = ResultOf<
  typeof PortfolioActivityQuery
>['portfolioActivity']
export type PortfolioActivityEvent = PortfolioActivity['events'][number]

export async function getPortfolioActivity(
  variables: GetPortfolioActivity,
  options?: RequestOptions,
): Promise<PortfolioActivity> {
  const result = await request(
    {
      url: SUSHI_DATA_API_GRAPHQL_URL,
      document: PortfolioActivityQuery,
      variables,
    },
    options,
  )

  if (!result?.portfolioActivity) {
    throw new Error('No portfolio activity')
  }

  return result.portfolioActivity
}
