'use client'

import { type ReactElement, type ReactNode, Suspense } from 'react'
import { PoolsFiltersProvider } from 'src/app/(networks)/_ui/pools-filters-provider'
import { ExplorePoolsSkeleton } from './pools/_ui/explore-pools-content'

export function Providers({ children }: { children: ReactNode }): ReactElement {
  return (
    <Suspense fallback={<ExplorePoolsSkeleton />}>
      <PoolsFiltersProvider>{children}</PoolsFiltersProvider>
    </Suspense>
  )
}
