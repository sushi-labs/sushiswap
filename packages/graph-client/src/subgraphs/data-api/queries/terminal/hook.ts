import type { ResultOf, VariablesOf } from 'gql.tada'
import { request } from '../../../../lib/request.js'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'

const effects = graphql(`
  fragment TerminalHookEffects on TerminalPoolHook @_unmask {
    address
    description
    streamCursor
    swapFee {
      lastRate
      nextRate {
        zeroForOne { op args value }
        oneForZero { op args value }
      }
    }
    charge {
      currency
      rate { op args value }
    }
  }
`)

const query = graphql(
  `
  query TerminalHook($pool: TerminalPoolKey!, $chainId: TerminalChainId!, $address: EvmAddress!) {
    terminal {
      pool(key: $pool) {
        __typename
        ... on TerminalUniswapV4Pool {
          hook { ...TerminalHookEffects }
        }
        ... on TerminalPancakeSwapInfinityPool {
          hook { ...TerminalHookEffects }
        }
      }
      hook(chainId: $chainId, address: $address) {
        poolCount
        firstSeenBlock
        contract {
          freshness
          observedBlock
          observedAt
          proxy
          beacon
          implementation
          owner { address kind }
          sourceMatch
          codeHash
        }
      }
    }
  }
`,
  [effects],
)

export type TerminalHookEffects = ResultOf<typeof effects>
export type TerminalHook = TerminalHookEffects & {
  info: ResultOf<typeof query>['terminal']['hook']
}

export async function getTerminalHook(
  variables: VariablesOf<typeof query>,
): Promise<TerminalHook | null> {
  const {
    terminal: { pool, hook },
  } = await request({
    url: SUSHI_DATA_API_GRAPHQL_URL,
    document: query,
    variables,
    requestHeaders: SUSHI_REQUEST_HEADERS,
  })
  if (
    !('hook' in pool) ||
    pool.hook?.address.toLowerCase() !== variables.address.toLowerCase()
  )
    return null
  return { ...pool.hook, info: hook }
}
