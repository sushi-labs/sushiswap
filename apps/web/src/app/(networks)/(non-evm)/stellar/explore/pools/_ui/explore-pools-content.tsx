import { Container, SkeletonBox } from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import { PoolsTableSkeleton } from '~stellar/_common/ui/explore-pools/pools-table'

export function ExplorePoolsContent({
  filters,
  children,
}: {
  filters: ReactNode
  children: ReactNode
}): ReactElement {
  return (
    <Container maxWidth="7xl" className="px-4 mb-8">
      <div className="flex flex-wrap items-center gap-3 md:mb-4">{filters}</div>
      {children}
    </Container>
  )
}

export function ExplorePoolsSkeleton(): ReactElement {
  return (
    <ExplorePoolsContent
      filters={
        <SkeletonBox
          aria-hidden="true"
          className="h-9 w-60 max-w-full !rounded-full"
        />
      }
    >
      <PoolsTableSkeleton />
    </ExplorePoolsContent>
  )
}
