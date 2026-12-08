'use client'

import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import type { SmartPoolChainId } from '@sushiswap/graph-client/data-api'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TextField,
} from '@sushiswap/ui'
import { type ReactElement, useState } from 'react'
import { VaultsList } from './vaults-list'
import { VaultsPortfolio } from './vaults-portfolio'

export function VaultsContent({
  chainId,
}: {
  chainId: SmartPoolChainId
}): ReactElement {
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <TabsList variant="rounded" aria-label="Vaults" className="w-fit">
          <TabsTrigger value="all" variant="rounded" className="md:min-w-28">
            All vaults
          </TabsTrigger>
          <TabsTrigger value="my" variant="rounded" className="md:min-w-28">
            My vaults
          </TabsTrigger>
        </TabsList>
        <TextField
          type="text"
          role="searchbox"
          inputMode="search"
          variant="ghost"
          icon={MagnifyingGlassIcon}
          iconProps={{ 'aria-hidden': true }}
          aria-label="Search vaults"
          placeholder="Search vaults"
          value={search}
          onValueChange={setSearch}
          className="text-sm !font-normal md:!rounded-xl"
          wrapperClassName="md:w-72"
        />
      </div>
      <TabsContent value={tab} className="md:mt-4">
        <div className="flex flex-col gap-8 md:gap-12 xl:gap-14">
          {tab === 'all' && <VaultsList chainId={chainId} search={search} />}
          <VaultsPortfolio
            chainId={chainId}
            search={tab === 'my' ? search : ''}
          />
        </div>
      </TabsContent>
    </Tabs>
  )
}
