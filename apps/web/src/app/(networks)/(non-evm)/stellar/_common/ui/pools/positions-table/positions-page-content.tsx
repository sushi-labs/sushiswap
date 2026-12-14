'use client'

import { MagnifyingGlassIcon } from '@heroicons/react/24/solid'
import { ChipInput, Container } from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import { TableFiltersSearchToken } from 'src/app/(networks)/_ui/table-filters-search-token'
import { TableFiltersResetButton } from '~evm/[chainId]/_ui/table-filters-reset-button'

export function PositionsPageContent({
  children,
  isLoading,
  networkSelector,
}: {
  children: ReactNode
  isLoading?: boolean
  networkSelector?: ReactNode
}): ReactElement {
  return (
    <Container maxWidth="7xl" className="px-4 mb-8">
      <div className="mb-3 flex flex-wrap items-center gap-3 md:mb-4">
        {isLoading ? (
          <div aria-hidden="true">
            <ChipInput
              size="sm"
              icon={MagnifyingGlassIcon}
              variant="outline"
              values={[]}
              onValueChange={() => {}}
              placeholder="Search"
              disabled
            />
          </div>
        ) : (
          <>
            <TableFiltersSearchToken />
            {networkSelector}
            <TableFiltersResetButton />
          </>
        )}
      </div>
      {children}
    </Container>
  )
}
