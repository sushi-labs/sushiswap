import { type RequestOptions, request } from 'src/lib/request.js'
import type { VariablesOf } from 'src/lib/types/variables.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'

export const SushiV3CollectsQuery = graphql(`
query V3Collects($address: EvmAddress!, $chainId: SushiSwapV3ChainId!) {
  v3Collects(address: $address, chainId: $chainId) {
    id
    logIndex
    amountUSD
    amount1
    amount0
    owner
    transaction {
      id
      blockNumber
      timestamp
    }
  }
}
`)

export type GetSushiV3Collects = VariablesOf<typeof SushiV3CollectsQuery>

export async function getSushiV3Collects(
  { ...variables }: GetSushiV3Collects,
  options?: RequestOptions,
) {
  const url = SUSHI_DATA_API_GRAPHQL_URL

  const result = await request(
    { url, document: SushiV3CollectsQuery, variables },
    options,
  )

  if (result) {
    return result.v3Collects
  }

  throw new Error(`Failed to fetch collects for ${variables.chainId}`)
}

export type SushiV3Collects = Awaited<ReturnType<typeof getSushiV3Collects>>
