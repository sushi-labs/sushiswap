import type {
  GlobalSearchResult,
  GlobalSearchType,
} from '@sushiswap/graph-client/data-api'
import { TrendingUp } from 'lucide-react'
import type { ReactElement, ReactNode } from 'react'
import {
  getGlobalSearchPoolHref,
  getGlobalSearchTokenHref,
} from 'src/lib/global-search/result-href'
import { SearchPoolRow, SearchTokenRow } from './search-result-row'

interface SearchResultListProps {
  results: GlobalSearchResult
  type: GlobalSearchType
  trending: boolean
  resultListId: string
  highlightedResultId?: string
  onNavigate: () => void
}

export function SearchResultList({
  results,
  type,
  trending,
  resultListId,
  highlightedResultId,
  onNavigate,
}: SearchResultListProps): ReactElement {
  const tokenRows =
    type === 'POOLS'
      ? []
      : results.tokens.map((token) => {
          const href = getGlobalSearchTokenHref(token)
          const id = `${resultListId}-token-${encodeURIComponent(token.id)}`
          return href ? (
            <SearchTokenRow
              key={`token:${token.id}`}
              id={id}
              highlighted={id === highlightedResultId}
              token={token}
              href={href}
              onNavigate={onNavigate}
            />
          ) : null
        })
  const poolRows =
    type === 'TOKENS' || trending
      ? []
      : results.pools.map((pool) => {
          const href = getGlobalSearchPoolHref(pool)
          const id = `${resultListId}-pool-${encodeURIComponent(pool.id)}`
          return href ? (
            <SearchPoolRow
              key={`pool:${pool.id}`}
              id={id}
              highlighted={id === highlightedResultId}
              pool={pool}
              href={href}
              onNavigate={onNavigate}
            />
          ) : null
        })

  // Keep empty ranks until the two lists are interleaved. Each request
  // extends the API prefixes, so new matches stay below existing rows.
  const rows: ReactElement[] = []
  const rankCount = Math.max(tokenRows.length, poolRows.length)
  for (let rank = 0; rank < rankCount; rank++) {
    const tokenRow = tokenRows[rank]
    const poolRow = poolRows[rank]
    if (tokenRow) rows.push(tokenRow)
    if (poolRow) rows.push(poolRow)
  }

  if (!rows.length) {
    return <SearchStatus>No results found.</SearchStatus>
  }

  return (
    <SearchResultSection
      title={trending ? 'Trending tokens' : undefined}
      trending={trending}
      gridId={resultListId}
    >
      {rows}
    </SearchResultSection>
  )
}

interface SearchResultSectionProps {
  title?: string
  trending?: boolean
  gridId?: string
  children: ReactNode
}

export function SearchResultSection({
  title,
  trending,
  gridId,
  children,
}: SearchResultSectionProps): ReactElement {
  return (
    <section className="pt-2" aria-label={title}>
      {title ? (
        <h3 className="flex items-center gap-2 pb-1 pt-2 text-sm text-muted-foreground">
          {trending ? (
            <TrendingUp aria-hidden="true" className="size-5" />
          ) : null}
          {title}
        </h3>
      ) : null}
      {gridId ? (
        <div
          id={gridId}
          role="grid"
          aria-label={title ?? 'Search results'}
          className="divide-y divide-accent"
        >
          {children}
        </div>
      ) : (
        <ul className="divide-y divide-accent">{children}</ul>
      )}
    </section>
  )
}

export function SearchStatus({
  children,
}: {
  children: ReactNode
}): ReactElement {
  return (
    <div
      role="status"
      className="flex min-h-28 shrink-0 flex-col items-center justify-center gap-2 px-4 text-sm text-muted-foreground"
    >
      {children}
    </div>
  )
}
