'use client'

import { useQueries } from '@tanstack/react-query'
import ms from 'ms'
import { useState } from 'react'
import {
  COW_LIMIT_CHAIN_IDS,
  type CowLimitChainId,
} from 'src/lib/swap/cow/chains'
import { isCowOrderOpen } from 'src/lib/swap/cow/order'
import {
  getCowOrdersPage,
  getOpenCowOrders,
} from 'src/lib/swap/cow/order-history'
import {
  getCowOpenOrdersQueryKey,
  getCowOrdersQueryKey,
} from 'src/lib/swap/cow/query-keys'
import type { CowOrder } from 'src/lib/swap/cow/schema'
import type { EvmAddress } from 'sushi/evm'

export type CowOrderRow = CowOrder & { chainId: CowLimitChainId }
export type CowOrderNetwork = 'All' | CowLimitChainId

interface HistoryPage {
  chainId: CowLimitChainId
  offset: number
}

interface CowOrdersResult {
  orders: CowOrderRow[]
  openCount: number
  openCounts: Partial<Record<CowOrderNetwork, number>>
  loading: boolean
  failedChains: CowLimitChainId[]
  retry(): void
  hasNextPage: boolean
  fetchingNextPage: boolean
  loadMore(): void
}

const refresh = {
  staleTime: ms('20s'),
  refetchInterval: ms('20s'),
  retry: 1,
}

export function useCowOrders({
  owner,
  network,
  showOpen,
  networkMenuOpen = false,
}: {
  owner?: EvmAddress
  network: CowOrderNetwork
  showOpen: boolean
  networkMenuOpen?: boolean
}): CowOrdersResult {
  const chains = network === 'All' ? COW_LIMIT_CHAIN_IDS : [network]
  const [extraPages, setExtraPages] = useState<HistoryPage[]>([])
  // Active orders can be anywhere in the history, even beyond loaded pages.
  const allOpen = useQueries({
    queries: COW_LIMIT_CHAIN_IDS.map((chainId) => ({
      ...refresh,
      queryKey: getCowOpenOrdersQueryKey(chainId, owner),
      queryFn: async () => {
        if (!owner) throw new Error('Connect a wallet to view orders')
        const orders = await getOpenCowOrders({ chainId, owner })
        // Overlapping pages can repeat a UID within the same order book.
        return [...new Map(orders.map((order) => [order.uid, order])).values()]
      },
      enabled: Boolean(
        owner && (networkMenuOpen || (showOpen && chains.includes(chainId))),
      ),
    })),
  })
  // Only show a total when every order book has returned a count.
  const openCounts: Partial<Record<CowOrderNetwork, number>> = {}
  let total = 0
  for (const [index, chainId] of COW_LIMIT_CHAIN_IDS.entries()) {
    const query = allOpen[index]
    if (!query.isSuccess) continue
    openCounts[chainId] = query.data.length
    total += query.data.length
  }
  if (allOpen.every((query) => query.isSuccess)) openCounts.All = total

  const open = allOpen.filter((_, index) =>
    chains.includes(COW_LIMIT_CHAIN_IDS[index]),
  )

  // Each order book advances independently and may skip non-Sushi pages.
  const pages = showOpen
    ? []
    : [
        ...chains.map((chainId) => ({ chainId, offset: 0 })),
        ...extraPages.filter(({ chainId }) => chains.includes(chainId)),
      ]
  const history = useQueries({
    queries: pages.map(({ chainId, offset }) => ({
      ...refresh,
      queryKey: [...getCowOrdersQueryKey(chainId, owner), 'history', offset],
      queryFn: () => {
        if (!owner) throw new Error('Connect a wallet to view orders')
        return getCowOrdersPage({ chainId, owner, offset })
      },
      enabled: Boolean(owner),
    })),
  })

  const queries = showOpen ? open : history
  const historyByOffset = new Map(
    pages.map(({ chainId, offset }, index) => [
      `${chainId}:${offset}`,
      history[index],
    ]),
  )
  const failedChains = new Set<CowLimitChainId>()
  const orders = new Map<string, CowOrderRow>()
  const nextPages: HistoryPage[] = []
  let fetchingNextPage = false
  let openCount = 0
  for (const [index, chainId] of chains.entries()) {
    const active = open[index]
    openCount += active.data?.length ?? 0
    if (showOpen) {
      if (active.isError) failedChains.add(chainId)
      for (const order of active.data ?? []) {
        orders.set(`${chainId}:${order.uid}`, { ...order, chainId })
      }
      continue
    }

    // Follow the current offsets after a refresh, ignoring obsolete pages.
    let offset: number | undefined = 0
    while (offset !== undefined) {
      const page = historyByOffset.get(`${chainId}:${offset}`)
      if (!page) {
        nextPages.push({ chainId, offset })
        break
      }
      if (page.isError) failedChains.add(chainId)
      if (offset && page.isPending) fetchingNextPage = true
      for (const order of page.data?.orders ?? []) {
        if (!isCowOrderOpen(order)) {
          orders.set(`${chainId}:${order.uid}`, { ...order, chainId })
        }
      }
      offset = page.data?.nextOffset
    }
  }

  return {
    orders: [...orders.values()].sort(
      (a, b) => Date.parse(b.creationDate) - Date.parse(a.creationDate),
    ),
    openCount,
    openCounts,
    loading: !orders.size && queries.some((query) => query.isPending),
    failedChains: [...failedChains],
    retry() {
      for (const query of queries) if (query.isError) void query.refetch()
    },
    hasNextPage: fetchingNextPage || nextPages.length > 0,
    fetchingNextPage,
    loadMore() {
      setExtraPages((current) => [...current, ...nextPages])
    },
  }
}
