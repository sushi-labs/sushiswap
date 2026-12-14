'use client'
import {
  getTerminalDiscoverPools,
  type TerminalChainId,
  type TerminalDiscoverPools,
  type TerminalPoolKey,
} from '@sushiswap/graph-client/data-api'
import { Button, ResponsiveDataTable } from '@sushiswap/ui'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { EvmNative } from 'sushi/evm'
import { MobileRowsSkeleton } from '../_ui/mobile-rows-skeleton'
import { TableCard } from '../_ui/table-card'
import { SEARCH_PARAM } from '../_ui/terminal-search'
import { DISCOVER_TABLE, discoverColumns } from './discover-columns'
import { DiscoverRowContext } from './discover-context'
import { toDiscoverRow } from './discover-row'
import { DiscoverRowsSkeleton } from './discover-skeleton'
import {
  DEFAULT_INTERVAL,
  type DiscoverTab,
  DiscoverToolbar,
  type Interval,
  type QuickBuySettings,
  quickBuyAmount,
} from './discover-toolbar'
import { QuickBuy } from './quick-buy'

const DEFAULT_QUICK_BUY_AMOUNTS = ['0.1', '0.5', '1'] as const

export function Discover({
  chainId,
  root,
  initial,
}: {
  chainId: TerminalChainId
  root: string
  initial: TerminalDiscoverPools
}) {
  const [tab, setTab] = useState<DiscoverTab>('top')
  const [interval, setInterval] = useState<Interval>(DEFAULT_INTERVAL)
  // The header search writes the (already debounced) query to the URL.
  const search = useSearchParams().get(SEARCH_PARAM)?.trim() ?? ''
  const [quickBuy, setQuickBuy] = useState<TerminalPoolKey>()
  const [quickBuySettings, setQuickBuySettings] = useState<QuickBuySettings>(
    () => ({
      amounts: DEFAULT_QUICK_BUY_AMOUNTS,
      active: 0,
      currency: EvmNative.fromChainId(chainId),
    }),
  )

  const client = useQueryClient()
  const queryKey = ['terminal', 'discover', chainId, interval.key, search, tab]
  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      getTerminalDiscoverPools({
        chainId,
        interval: interval.key,
        search: search || undefined,
        launchPoolsOnly: tab === 'trending' ? true : undefined,
        after: pageParam,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.endCursor : null,
    initialData:
      tab === 'top' && !search && interval.key === DEFAULT_INTERVAL.key
        ? { pages: [initial], pageParams: [null] }
        : undefined,
    // Preserve the ranking while reading deeper pages, including on focus or remount.
    staleTime: (query) =>
      (query.state.data?.pages.length ?? 0) > 1 ? Infinity : 10_000,
    refetchInterval: (query) =>
      query.state.data?.pages.length === 1 && query.state.status === 'success'
        ? 30_000
        : false,
    retry: false,
  })
  const pools = useMemo(
    () =>
      query.data?.pages.flatMap((page) => page.nodes.map(toDiscoverRow)) ?? [],
    [query.data],
  )
  const { fetchNextPage, hasNextPage, isFetching, isError } = query
  const sentinel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = sentinel.current
    if (
      !element ||
      !hasNextPage ||
      isFetching ||
      isError ||
      typeof IntersectionObserver === 'undefined'
    )
      return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void fetchNextPage({ cancelRefetch: false })
      },
      // Start the next batch about two pool rows before the footer.
      { rootMargin: '0px 0px 150px 0px' },
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [fetchNextPage, hasNextPage, isFetching, isError])

  const needsFreshRanking =
    query.isFetchNextPageError &&
    (query.error.message.includes('Refresh the first page') ||
      query.error.message === 'Invalid page cursor')

  const columns = useMemo(
    () => discoverColumns(interval.label),
    [interval.label],
  )

  const amount = quickBuyAmount(quickBuySettings)
  const { symbol } = quickBuySettings.currency
  const rowContext = useMemo<DiscoverRowContext>(
    () => ({ chainId, quickBuy: { amount, symbol }, onQuickBuy: setQuickBuy }),
    [chainId, amount, symbol],
  )

  return (
    <section className="flex flex-col">
      <DiscoverToolbar
        tab={tab}
        onTabChange={setTab}
        interval={interval}
        onIntervalChange={setInterval}
        root={root}
        chainId={chainId}
        quickBuy={quickBuySettings}
        onQuickBuyChange={setQuickBuySettings}
      />
      <TableCard>
        {query.isError && !query.isFetchNextPageError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-red"
          >
            Pool ranking unavailable.
            <Button
              size="xs"
              variant="secondary"
              onClick={() => void query.refetch()}
            >
              Retry
            </Button>
          </div>
        )}
        <DiscoverRowContext.Provider value={rowContext}>
          <ResponsiveDataTable
            breakpoint="lg"
            manualSorting
            loading={query.isPending}
            columns={columns}
            data={pools}
            linkFormatter={(row) => `${root}/pool/${row.pool.key}`}
            desktop={DISCOVER_TABLE}
            mobile={{
              skeleton: (
                <MobileRowsSkeleton
                  columns={columns}
                  count={DISCOVER_TABLE.skeletonRowCount}
                />
              ),
            }}
          />
        </DiscoverRowContext.Provider>
        {hasNextPage && (
          <div ref={sentinel}>
            {query.isFetchingNextPage ? (
              <div role="status">
                <span className="sr-only">Loading more pools</span>
                <div
                  aria-hidden="true"
                  className="motion-reduce:[&_*]:!animate-none"
                >
                  <DiscoverRowsSkeleton count={3} showColumnHeaders={false} />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-3 border-t border-accent px-4 py-3">
                {query.isFetchNextPageError && (
                  <span role="alert" className="text-sm text-muted-foreground">
                    {needsFreshRanking
                      ? 'This ranking is out of date.'
                      : 'Unable to load more pools.'}
                  </span>
                )}
                <Button
                  size="xs"
                  variant="secondary"
                  disabled={isFetching}
                  onClick={() =>
                    needsFreshRanking
                      ? void client.resetQueries({ queryKey, exact: true })
                      : void fetchNextPage({ cancelRefetch: false })
                  }
                >
                  {needsFreshRanking
                    ? 'Refresh rankings'
                    : query.isFetchNextPageError
                      ? 'Try again'
                      : 'Load more pools'}
                </Button>
              </div>
            )}
          </div>
        )}
      </TableCard>
      {quickBuy && (
        <QuickBuy
          pool={quickBuy}
          chainId={chainId}
          amount={quickBuyAmount(quickBuySettings)}
          payCurrency={quickBuySettings.currency}
          onClose={() => setQuickBuy(undefined)}
        />
      )}
    </section>
  )
}
