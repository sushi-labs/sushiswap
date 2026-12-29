/** @vitest-environment jsdom */

import type {
  GlobalSearchPool,
  GlobalSearchResult,
  GlobalSearchToken,
} from '@sushiswap/graph-client/data-api'
import { renderToStaticMarkup } from 'react-dom/server'
import { getGlobalSearchPoolHref } from 'src/lib/global-search/result-href'
import { type EvmAddress, EvmChainId, normalizeEvmAddress } from 'sushi/evm'
import { expect, it, vi } from 'vitest'
import { SearchResultList } from './search-result-list'

vi.mock('./search-result-row', () => ({
  SearchTokenRow: ({ token }: { token: GlobalSearchToken }) => (
    <div role="row" tabIndex={-1}>
      {token.name}
    </div>
  ),
  SearchPoolRow: ({ pool }: { pool: GlobalSearchPool }) => (
    <div role="row" tabIndex={-1}>
      {pool.name}
    </div>
  ),
}))

function addressFor(id: number): EvmAddress<'n'> {
  return normalizeEvmAddress(`0x${id.toString(16).padStart(40, '0')}`)
}

function tokenAtRank(rank: number): GlobalSearchToken {
  return {
    id: `token-${rank}`,
    chainId: EvmChainId.ETHEREUM,
    address: addressFor(rank),
    name: `Token ${rank}`,
    symbol: `T${rank}`,
    decimals: 18,
    approvalStatus: 'APPROVED',
    logoUrl: null,
  }
}

function poolAtRank(rank: number): GlobalSearchPool {
  return {
    id: `pool-${rank}`,
    chainId: EvmChainId.ETHEREUM,
    identifier: addressFor(100 + rank),
    name: `Pool ${rank}`,
    protocol: 'SUSHISWAP_V3',
    token0: tokenAtRank(1),
    token1: tokenAtRank(3),
  }
}

function renderRows(results: GlobalSearchResult): (string | null)[] {
  const container = document.createElement('div')
  container.innerHTML = renderToStaticMarkup(
    <SearchResultList
      results={results}
      type="ALL"
      trending={false}
      resultListId="search-results"
      onNavigate={vi.fn()}
    />,
  )

  expect(container.querySelectorAll('[role="grid"]')).toHaveLength(1)
  return Array.from(
    container.querySelectorAll('#search-results > [role="row"]'),
    (row) => row.textContent,
  )
}

it('preserves mixed result order when a later page extends both ranked lists', () => {
  const initial: GlobalSearchResult = {
    tokens: [
      tokenAtRank(1),
      { ...tokenAtRank(2), chainId: EvmChainId.SEPOLIA },
    ],
    pools: [poolAtRank(1), poolAtRank(2)],
  }
  const initialRows = renderRows(initial)
  expect(initialRows).toEqual(['Token 1', 'Pool 1', 'Pool 2'])

  expect(
    renderRows({
      tokens: [...initial.tokens, tokenAtRank(3), tokenAtRank(4)],
      pools: [...initial.pools, poolAtRank(3)],
    }),
  ).toEqual([...initialRows, 'Token 3', 'Pool 3', 'Token 4'])
})

it('links indexed V4 pool IDs to the V4 detail page', () => {
  const identifier = `0x${'1'.repeat(64)}`
  const pool = {
    chainId: EvmChainId.ROBINHOOD,
    protocol: 'SUSHISWAP_V4',
    identifier,
  } as const

  expect(getGlobalSearchPoolHref(pool)).toBe(`/robinhood/pool/v4/${identifier}`)
  expect(
    getGlobalSearchPoolHref({ ...pool, identifier: addressFor(1) }),
  ).toBeUndefined()
  expect(
    getGlobalSearchPoolHref({ ...pool, chainId: EvmChainId.POLYGON }),
  ).toBeUndefined()
})
