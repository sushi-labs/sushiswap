'use client'

import { ChevronRightIcon } from '@heroicons/react/24/outline'
import { Button, Card, Chip, classNames, SkeletonBox } from '@sushiswap/ui'
import { type ReactElement, useMemo, useState } from 'react'
import { getPortfolioTokenTotals } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/get-portfolio-token-totals'
import {
  NetworkFilter,
  type NetworkFilterType,
} from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/network-filter'
import type { usePortfolioWallet } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/use-portfolio-wallet'
import { formatPortfolioUSD } from '../../_lib/format-portfolio-usd'
import { PortfolioHoldingsSearch } from './portfolio-holdings-search'
import {
  DESKTOP_PREVIEW_SIZE,
  PortfolioHoldingsTable,
} from './portfolio-holdings-table'
import type { PortfolioHoldingCurrency } from './types'

interface PortfolioHoldingsProps {
  wallet: ReturnType<typeof usePortfolioWallet>
  onSend(currency: PortfolioHoldingCurrency): void
  onViewAll?: () => void
}

export function PortfolioHoldings({
  wallet,
  onSend,
  onViewAll,
}: PortfolioHoldingsProps): ReactElement {
  const { data, isLoading, isError, refetch } = wallet
  const [showSearch, setShowSearch] = useState(false)
  const [search, setSearch] = useState('')
  const [network, setNetwork] = useState<NetworkFilterType>('All')
  const query = search.trim().toLowerCase()
  const networks = useMemo<NetworkFilterType[]>(
    () => ['All', ...new Set(data?.tokens.map(({ chainId }) => chainId))],
    [data?.tokens],
  )
  const selectedChainId = networks.includes(network) ? network : 'All'
  const isFiltered = Boolean(query) || selectedChainId !== 'All'
  const tokens = useMemo(
    () =>
      (data?.tokens ?? [])
        .filter(
          (token) =>
            (selectedChainId === 'All' || selectedChainId === token.chainId) &&
            [token.name, token.symbol, token.address].some((value) =>
              value.toLowerCase().includes(query),
            ),
        )
        .sort((a, b) => (b.amountUSD ?? -1) - (a.amountUSD ?? -1)),
    [data?.tokens, query, selectedChainId],
  )
  const isPreview = Boolean(onViewAll && !isFiltered)

  return (
    <Card
      variant="outline"
      className="min-w-0 space-y-3 border-transparent lg:border-accent lg:bg-secondary lg:p-5"
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
        <h2 className="col-start-1 row-start-1 flex items-center gap-2 text-lg font-semibold">
          Tokens
          {data && <Chip variant="muted">{tokens.length}</Chip>}
        </h2>
        {data && (
          <>
            <div className="col-span-full row-start-2 flex min-w-0 items-center justify-end gap-2 sm:col-span-1 sm:col-start-2 sm:row-start-1">
              <PortfolioHoldingsSearch
                isOpen={showSearch}
                onOpenChange={setShowSearch}
                value={search}
                onValueChange={setSearch}
              />
              <NetworkFilter
                options={networks}
                selectedChainId={selectedChainId}
                onSelectChainId={setNetwork}
                triggerClassName="!rounded-full"
              />
            </div>
            <span className="col-start-3 row-start-1 justify-self-end rounded-full border border-accent bg-background px-2 py-2 text-sm font-semibold tabular-nums xs:px-3">
              {formatPortfolioUSD(
                isFiltered
                  ? getPortfolioTokenTotals(tokens).totalUSD
                  : data.totalUSD,
              )}
            </span>
          </>
        )}
      </div>

      {data?.status === 'PARTIAL' && (
        <p className="text-xs text-muted-foreground">
          Some networks couldn’t be loaded.
        </p>
      )}

      {isLoading ? (
        <div className="space-y-2" role="status">
          <span className="sr-only">Loading tokens</span>
          <SkeletonBox className="h-12 w-full" />
          <SkeletonBox className="h-12 w-full" />
          <SkeletonBox className="h-12 w-full" />
        </div>
      ) : isError && !data ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">Couldn’t load tokens.</p>
          <Button variant="outline" size="xs" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      ) : tokens.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">
          {isFiltered ? 'No matching tokens.' : 'No tokens to display.'}
        </p>
      ) : (
        <PortfolioHoldingsTable
          tokens={tokens}
          isPreview={isPreview}
          onSend={onSend}
        />
      )}

      {isPreview && tokens.length >= DESKTOP_PREVIEW_SIZE && (
        <div
          className={classNames(
            'text-center',
            tokens.length === DESKTOP_PREVIEW_SIZE && 'lg:hidden',
          )}
        >
          <Button
            variant="ghost"
            size="sm"
            icon={ChevronRightIcon}
            iconPosition="end"
            onClick={onViewAll}
          >
            View all {tokens.length} tokens
          </Button>
        </div>
      )}
    </Card>
  )
}
