import type { GlobalSearchType } from '@sushiswap/graph-client/data-api'
import { Button } from '@sushiswap/ui'
import { type ReactElement, useCallback, useEffect, useRef } from 'react'
import { useGlobalSearch } from 'src/lib/hooks/api/use-global-search'
import type { ChainId } from 'sushi'
import { SearchResultList, SearchStatus } from './search-result-list'
import { SearchResultsSkeleton } from './search-results-skeleton'

const INITIAL_RESULT_COUNT = 6
const PAGINATION_SKELETON_COUNT = 3

interface SearchResultsProps {
  query: string
  chainId: ChainId | undefined
  type: GlobalSearchType
  enabled: boolean
  resultListId: string
  highlightedResultId?: string
  onClearHighlight: () => void
  onNavigate: () => void
}

export function SearchResults({
  query,
  chainId,
  type,
  enabled,
  resultListId,
  highlightedResultId,
  onClearHighlight,
  onNavigate,
}: SearchResultsProps): ReactElement | null {
  const viewportRef = useRef<HTMLDivElement>(null)
  const pageEndRef = useRef<HTMLDivElement>(null)
  const {
    data,
    isPending,
    isError,
    isFetching,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage,
    isFetchNextPageError,
    refetch,
  } = useGlobalSearch({
    query,
    chainIds: chainId === undefined ? undefined : [chainId],
    type,
    first: INITIAL_RESULT_COUNT,
    enabled,
  })
  const results = data?.pages.at(-1)
  const canLoadMore =
    enabled && hasNextPage && !isFetching && !isFetchNextPageError

  const loadNextPage = useCallback((): void => {
    void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage])

  useEffect(() => {
    const viewport = viewportRef.current
    const pageEnd = pageEndRef.current
    if (!canLoadMore || !results || !viewport || !pageEnd) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          pageEndRef.current !== pageEnd ||
          !entries.some((entry) => entry.isIntersecting)
        ) {
          return
        }
        observer.disconnect()
        loadNextPage()
      },
      { root: viewport, rootMargin: '0px 0px 64px 0px' },
    )
    observer.observe(pageEnd)
    return () => observer.disconnect()
  }, [canLoadMore, loadNextPage, results])

  useEffect(() => {
    if (
      highlightedResultId &&
      (!results || !document.getElementById(highlightedResultId))
    ) {
      onClearHighlight()
    }
  }, [highlightedResultId, onClearHighlight, results])

  if (!enabled || isPending) {
    return (
      <div className="min-h-0 overflow-hidden px-4 pb-3 sm:px-6">
        <SearchResultsSkeleton
          count={INITIAL_RESULT_COUNT}
          type={type}
          trending={!query && enabled}
        />
      </div>
    )
  }

  if (!results && isError) {
    return (
      <SearchStatus>
        Search is unavailable.
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void refetch()}
        >
          Try again
        </Button>
      </SearchStatus>
    )
  }

  if (!results) return null

  return (
    <div
      ref={viewportRef}
      className="scroll min-h-0 overflow-y-auto px-4 pb-3 sm:px-6"
    >
      <SearchResultList
        results={results}
        type={type}
        trending={!query}
        resultListId={resultListId}
        highlightedResultId={highlightedResultId}
        onNavigate={onNavigate}
      />
      {canLoadMore ? (
        <div ref={pageEndRef} aria-hidden="true" className="h-px" />
      ) : null}
      {isFetchingNextPage ? (
        <SearchResultsSkeleton
          count={PAGINATION_SKELETON_COUNT}
          type={type}
          loadingMore
        />
      ) : null}
      {hasNextPage && isFetchNextPageError ? (
        <div className="flex justify-center pt-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={loadNextPage}
            disabled={isFetching}
          >
            Retry loading more
          </Button>
        </div>
      ) : null}
    </div>
  )
}
