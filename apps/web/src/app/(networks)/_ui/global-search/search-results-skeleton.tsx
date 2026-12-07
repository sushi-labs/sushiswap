import type { GlobalSearchType } from '@sushiswap/graph-client/data-api'
import { SkeletonCircle, SkeletonText } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { SearchResultSection } from './search-result-list'
import { SearchResultRowLayout } from './search-result-row'

interface SearchResultsSkeletonProps {
  count: number
  type: GlobalSearchType
  trending?: boolean
  loadingMore?: boolean
}

export function SearchResultsSkeleton({
  count,
  type,
  trending = false,
  loadingMore = false,
}: SearchResultsSkeletonProps): ReactElement {
  const showPool = type === 'POOLS'
  const title = trending ? 'Trending tokens' : undefined

  return (
    <>
      <p role="status" className="sr-only">
        {loadingMore ? 'Loading more results…' : 'Searching…'}
      </p>
      <div aria-hidden="true">
        <SearchResultSection title={title} trending={trending}>
          {Array.from({ length: count }, (_, row) => (
            <li key={row}>
              <div className="-mx-2">
                <SearchResultRowLayout
                  icons={
                    <>
                      {showPool ? (
                        <div className="flex items-center -space-x-3">
                          <SkeletonCircle radius={30} />
                          <SkeletonCircle radius={30} />
                        </div>
                      ) : (
                        <SkeletonCircle radius={46} />
                      )}
                      <SkeletonCircle
                        radius={18}
                        className="absolute -bottom-0.5 -right-0.5 ring-2 ring-background"
                      />
                    </>
                  }
                  details={
                    <>
                      <SkeletonText className="!w-3/4 max-w-36" />
                      <SkeletonText fontSize="sm" className="!w-1/2 max-w-24" />
                    </>
                  }
                  address={
                    <SkeletonText fontSize="xs" className="!w-16 sm:!w-20" />
                  }
                />
              </div>
            </li>
          ))}
        </SearchResultSection>
      </div>
    </>
  )
}
