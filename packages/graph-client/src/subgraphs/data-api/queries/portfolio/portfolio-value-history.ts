import type { ResultOf } from 'gql.tada'
import { type RequestOptions, request } from 'src/lib/request.js'
import type { VariablesOf } from 'src/lib/types/variables.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'

export const PortfolioValueHistoryQuery = graphql(`
  query PortfolioValueHistory(
    $wallets: PortfolioWalletsInput!
    $range: PortfolioValueHistoryRange!
  ) {
    portfolioValueHistory(wallets: $wallets, range: $range) {
      totalUSD
      changeUSD
      percentChangeUSD
      availableFrom
      availableTo
      points {
        timestamp
        totalUSD
        tokensUSD
        vaultsUSD
      }
    }
  }
`)

export type GetPortfolioValueHistory = VariablesOf<
  typeof PortfolioValueHistoryQuery
>
export type PortfolioValueHistory = ResultOf<
  typeof PortfolioValueHistoryQuery
>['portfolioValueHistory']
export type PortfolioValueHistoryPoint = PortfolioValueHistory['points'][number]

export async function getPortfolioValueHistory(
  variables: GetPortfolioValueHistory,
  options?: RequestOptions,
): Promise<PortfolioValueHistory> {
  const result = await request(
    {
      url: SUSHI_DATA_API_GRAPHQL_URL,
      document: PortfolioValueHistoryQuery,
      variables,
    },
    options,
  )

  if (!result?.portfolioValueHistory) {
    throw new Error('No portfolio value history')
  }

  return result.portfolioValueHistory
}
