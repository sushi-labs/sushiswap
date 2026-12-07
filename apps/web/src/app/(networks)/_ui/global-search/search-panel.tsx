import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline'
import type { GlobalSearchType } from '@sushiswap/graph-client/data-api'
import { useDebounce } from '@sushiswap/hooks'
import {
  DialogClose,
  DialogTitle,
  IconButton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TextField,
} from '@sushiswap/ui'
import { type ReactElement, useMemo, useState } from 'react'
import { SUPPORTED_NETWORKS } from 'src/config'
import { NetworkSelectorBar } from 'src/lib/wagmi/components/token-selector/network-selector-bar'
import type { ChainId } from 'sushi'
import { useSearchKeyboardNavigation } from './search-keyboard-navigation'
import { SearchStatus } from './search-result-list'
import { SearchResults } from './search-results'

const SEARCH_TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'TOKENS', label: 'Tokens' },
  { value: 'POOLS', label: 'Pools' },
] as const satisfies readonly { value: GlobalSearchType; label: string }[]

const SEARCH_NETWORKS = SUPPORTED_NETWORKS

const searchPlaceholder = 'Search by name, symbol, or address'

interface SearchPanelProps {
  onNavigate: () => void
}

export function SearchPanel({ onNavigate }: SearchPanelProps): ReactElement {
  const [query, setQuery] = useState('')
  const [type, setType] = useState<GlobalSearchType>('ALL')
  const [chainId, setChainId] = useState<ChainId>()
  const {
    resultListId,
    highlightedResultId,
    clearHighlight,
    handleSearchKeyDown,
  } = useSearchKeyboardNavigation()
  const searchTerm = query.trim()
  const debouncedQuery = useDebounce(searchTerm, 250)

  function selectNetwork(network: ChainId | undefined): void {
    clearHighlight()
    setChainId(network)
  }

  const content = useMemo(
    () =>
      type === 'POOLS' && !searchTerm ? (
        <SearchStatus>Enter a search to see pools.</SearchStatus>
      ) : (
        <SearchResults
          key={`${debouncedQuery}:${chainId ?? ''}`}
          query={debouncedQuery}
          chainId={chainId}
          type={type}
          enabled={searchTerm === debouncedQuery}
          resultListId={resultListId}
          highlightedResultId={highlightedResultId}
          onClearHighlight={clearHighlight}
          onNavigate={onNavigate}
        />
      ),
    [
      debouncedQuery,
      chainId,
      type,
      searchTerm,
      resultListId,
      highlightedResultId,
      clearHighlight,
      onNavigate,
    ],
  )

  return (
    <>
      <DialogTitle className="sr-only">Search tokens and pools</DialogTitle>
      <div className="flex shrink-0 items-center gap-2 border-b border-accent px-4 py-3 sm:gap-3 sm:px-6">
        <TextField
          type="text"
          variant="naked"
          role="searchbox"
          aria-controls={highlightedResultId ? resultListId : undefined}
          aria-activedescendant={highlightedResultId}
          enterKeyHint="search"
          aria-label={searchPlaceholder}
          placeholder={searchPlaceholder}
          icon={MagnifyingGlassIcon}
          iconProps={{ 'aria-hidden': true, className: '!left-0' }}
          value={query}
          onValueChange={(value) => {
            clearHighlight()
            setQuery(value)
          }}
          onKeyDown={handleSearchKeyDown}
          onBlur={clearHighlight}
          className="!bg-transparent !pl-8 !text-base placeholder:text-muted-foreground"
        />
        <DialogClose asChild>
          <IconButton
            name="Close search"
            icon={XMarkIcon}
            variant="ghost"
            size="sm"
            className="shrink-0 text-muted-foreground"
          />
        </DialogClose>
      </div>
      <Tabs
        value={type}
        onValueChange={(value) => {
          const tab = SEARCH_TABS.find((tab) => tab.value === value)
          if (tab) {
            clearHighlight()
            setType(tab.value)
          }
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <TabsList
          variant="underline"
          aria-label="Search result type"
          className="shrink-0 px-4 sm:px-6"
        >
          {SEARCH_TABS.map(({ value, label }) => (
            <TabsTrigger
              key={value}
              value={value}
              variant="underline"
              className="!py-3"
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="shrink-0 px-4 sm:px-6">
          <div className="border-b border-accent">
            <NetworkSelectorBar
              networks={SEARCH_NETWORKS}
              selectedNetwork={chainId}
              onSelect={selectNetwork}
              onSelectAll={() => selectNetwork(undefined)}
            />
          </div>
        </div>
        {SEARCH_TABS.map(({ value }) => (
          <TabsContent
            key={value}
            value={value}
            className="!mt-0 min-h-0 data-[state=active]:flex data-[state=active]:flex-col"
          >
            {type === value ? content : null}
          </TabsContent>
        ))}
      </Tabs>
    </>
  )
}
