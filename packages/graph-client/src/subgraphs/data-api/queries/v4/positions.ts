import type { ResultOf } from 'gql.tada'

import { type RequestOptions, request } from 'src/lib/request.js'
import { type EvmAddress, EvmChainId } from 'sushi/evm'
import { zeroAddress } from 'viem'
import { SUSHI_DATA_API_GRAPHQL_URL } from '../../data-api-host.js'
import { graphql } from '../../graphql.js'
import { SUSHI_REQUEST_HEADERS } from '../../request-headers.js'
import type { SushiSwapV4ChainId } from '../../types/SushiSwapV4ChainId.js'

const sushiV4Deployments = {
  [EvmChainId.ROBINHOOD]: 'sushi-v4-robinhood',
} satisfies Record<SushiSwapV4ChainId, string>

const V4PositionFragment = graphql(`
  fragment V4PositionFields on TerminalPosition @_unmask {
    id
    owner
    tickLower
    tickUpper
    salt
    liquidity
    amount0
    amount1
    amountUsd
    inRange
    createdAt
    token {
      positionManager
      tokenId
      holder
    }
    pendingFees {
      amount0
      amount1
    }
    pool {
      key
      token0 {
        address
        symbol
        decimals
      }
      token1 {
        address
        symbol
        decimals
      }
      fee
      ... on TerminalPancakeSwapInfinityPool {
        protocolPoolId
        manager
        hook {
          address
          capabilities
        }
        parameters
        tickSpacing
      }
    }
  }
`)

export const V4PositionsQuery = graphql(
  `
  query V4Positions($chainId: TerminalChainId!, $holder: EvmAddress!, $deployments: [String!]!, $after: String) {
    terminal {
      positions(input: { chainId: $chainId, holder: $holder, deployments: $deployments, first: 100, after: $after, pendingFees: true }) {
        nodes {
          ...V4PositionFields
        }
        endCursor
        hasMore
      }
    }
  }
`,
  [V4PositionFragment],
)

type RawV4Position = ResultOf<typeof V4PositionFragment>

function parseV4Position(chainId: SushiSwapV4ChainId, raw: RawV4Position) {
  const { pool } = raw
  if (!('protocolPoolId' in pool) || !raw.token) return null

  return {
    id: raw.id,
    chainId,
    tokenId: BigInt(raw.token.tokenId),
    positionManager: raw.token.positionManager,
    holder: raw.token.holder ?? null,
    tickLower: raw.tickLower,
    tickUpper: raw.tickUpper,
    liquidity: BigInt(raw.liquidity),
    amount0: BigInt(raw.amount0),
    amount1: BigInt(raw.amount1),
    amountUSD: raw.amountUsd ?? null,
    inRange: raw.inRange,
    createdAt: raw.createdAt,
    pendingFees: raw.pendingFees
      ? {
          amount0: BigInt(raw.pendingFees.amount0),
          amount1: BigInt(raw.pendingFees.amount1),
        }
      : null,
    pool: {
      poolId: pool.protocolPoolId,
      poolManager: pool.manager,
      currency0: pool.token0.address,
      currency1: pool.token1.address,
      symbol0: pool.token0.symbol,
      symbol1: pool.token1.symbol,
      decimals0: pool.token0.decimals,
      decimals1: pool.token1.decimals,
      hooks: pool.hook?.address ?? zeroAddress,
      parameters: pool.parameters,
      tickSpacing: pool.tickSpacing,
      // Terminal reports 0 for hook-set fees, but a fixed fee can also be 0.
      fee: pool.hook?.capabilities.includes('SET_SWAP_FEE')
        ? { __typename: 'TerminalDynamicFee' as const }
        : { __typename: 'TerminalStaticFee' as const, rate: pool.fee },
    },
  }
}

export type V4Position = NonNullable<ReturnType<typeof parseV4Position>>

/** All SushiSwap V4 position manager tokens `holder` holds on a chain. */
export async function getV4Positions(
  { chainId, holder }: { chainId: SushiSwapV4ChainId; holder: EvmAddress },
  options?: RequestOptions,
): Promise<V4Position[]> {
  const positions: V4Position[] = []
  const deployments = [sushiV4Deployments[chainId]]
  let after: string | null = null
  const seenCursors = new Set<string>()

  while (true) {
    const result: ResultOf<typeof V4PositionsQuery> = await request(
      {
        url: SUSHI_DATA_API_GRAPHQL_URL,
        document: V4PositionsQuery,
        variables: { chainId, holder, deployments, after },
        requestHeaders: SUSHI_REQUEST_HEADERS,
      },
      options,
    )

    const page: ResultOf<typeof V4PositionsQuery>['terminal']['positions'] =
      result.terminal.positions
    for (const node of page.nodes) {
      const position = parseV4Position(chainId, node)
      if (position) positions.push(position)
    }
    if (!page.hasMore) return positions
    if (!page.endCursor || seenCursors.has(page.endCursor)) {
      throw new Error('Invalid V4 positions cursor')
    }
    after = page.endCursor
    seenCursors.add(after)
  }
}
