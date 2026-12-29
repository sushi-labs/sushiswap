import { type RequestOptions, request } from 'src/lib/request.js'
import type { VariablesOf } from 'src/lib/types/variables.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'

export const SushiV3BurnsQuery = graphql(`
query V3Burns($address: EvmAddress!, $chainId: SushiSwapV3ChainId!) {
  v3Burns(address: $address, chainId: $chainId) {
    id
    logIndex
    amountUSD
    amount1
    amount0
    amount
    origin
    owner
    transaction {
      id
      blockNumber
      timestamp
    }
  }
}
`)

export type GetSushiV3Burns = VariablesOf<typeof SushiV3BurnsQuery>

export async function getSushiV3Burns(
  { ...variables }: GetSushiV3Burns,
  options?: RequestOptions,
) {
  const url = SUSHI_DATA_API_GRAPHQL_URL

  const result = await request(
    { url, document: SushiV3BurnsQuery, variables },
    options,
  )

  if (result) {
    return result.v3Burns
  }

  throw new Error(`Failed to fetch burns for ${variables.chainId}`)
}

export type SushiV3Burns = Awaited<ReturnType<typeof getSushiV3Burns>>
