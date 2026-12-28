/** @vitest-environment jsdom */

import { OrderStatus } from '@cowprotocol/cow-sdk'
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { COW_LIMIT_CHAIN_IDS } from 'src/lib/swap/cow/chains'
import {
  getCowOrdersPage,
  getOpenCowOrders,
} from 'src/lib/swap/cow/order-history'
import type { CowOrder } from 'src/lib/swap/cow/schema'
import { historyOrder, owner, token0 } from 'src/lib/swap/cow/test-fixtures'
import { EvmChainId } from 'sushi/evm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useCowOrders } from './use-cow-orders'

vi.mock('src/lib/swap/cow/order-history', () => ({
  getCowOrdersPage: vi.fn(),
  getOpenCowOrders: vi.fn(),
}))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const ethereum = EvmChainId.ETHEREUM
const robinhood = EvmChainId.ROBINHOOD
let client: QueryClient
let root: Root
let result: ReturnType<typeof useCowOrders>

beforeEach(() => {
  notifyManager.setNotifyFunction((callback) => act(callback))
  client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } })
  root = createRoot(document.createElement('div'))
})

afterEach(() => {
  act(() => root.unmount())
  client.clear()
  notifyManager.setNotifyFunction((callback) => callback())
  vi.resetAllMocks()
})

type OrdersProps = Parameters<typeof useCowOrders>[0]

function Probe(props: OrdersProps): null {
  result = useCowOrders(props)
  return null
}

function renderOrders(props: OrdersProps): void {
  act(() =>
    root.render(
      <QueryClientProvider client={client}>
        <Probe {...props} />
      </QueryClientProvider>,
    ),
  )
}

it('follows each history scan offset and merges closed orders newest first', async () => {
  const open = await historyOrder()
  const latest: CowOrder = {
    ...open,
    status: OrderStatus.CANCELLED,
    creationDate: '2025-01-03',
  }
  const middle = { ...latest, creationDate: '2025-01-02' }
  const oldest: CowOrder = {
    ...latest,
    uid: '0x01',
    creationDate: '2025-01-01',
  }
  vi.mocked(getCowOrdersPage).mockImplementation(
    async ({ chainId, offset }) => {
      if (chainId === ethereum && offset === 0)
        return { orders: [latest, open], nextOffset: 50 }
      if (chainId === robinhood && offset === 0)
        return { orders: [], nextOffset: 250 }
      if (chainId === ethereum && offset === 50)
        return { orders: [oldest], nextOffset: undefined }
      if (chainId === robinhood && offset === 250)
        return { orders: [middle], nextOffset: undefined }
      return { orders: [], nextOffset: undefined }
    },
  )

  renderOrders({ owner: owner.address, network: 'All', showOpen: false })
  await vi.waitFor(() => expect(result.hasNextPage).toBe(true))
  expect(result.orders).toEqual([{ ...latest, chainId: ethereum }])
  act(() => result.loadMore())
  await vi.waitFor(() => expect(result.orders).toHaveLength(3))
  expect(result.orders).toEqual([
    { ...latest, chainId: ethereum },
    { ...middle, chainId: robinhood },
    { ...oldest, chainId: ethereum },
  ])
  expect(result.hasNextPage).toBe(false)
  expect(getCowOrdersPage).toHaveBeenCalledTimes(COW_LIMIT_CHAIN_IDS.length + 2)
  expect(getOpenCowOrders).not.toHaveBeenCalled()
})

it('loads counts across networks on demand without changing the filtered list', async () => {
  const open = await historyOrder()
  vi.mocked(getOpenCowOrders).mockImplementation(async ({ chainId }) => {
    if (chainId === ethereum) return [open, { ...open, uid: '0x02' }]
    return chainId === robinhood ? [open, open] : []
  })
  const props = {
    owner: owner.address,
    network: robinhood,
    showOpen: true,
  } as const
  renderOrders(props)
  await vi.waitFor(() => expect(result.openCount).toBe(1))
  expect(getOpenCowOrders).toHaveBeenCalledTimes(1)

  renderOrders({ ...props, networkMenuOpen: true })
  await vi.waitFor(() => expect(result.openCounts.All).toBe(3))
  expect(result.openCounts[ethereum]).toBe(2)
  expect(result.openCounts[robinhood]).toBe(1)
  expect(result.openCounts[EvmChainId.POLYGON]).toBe(0)
  expect(result.openCount).toBe(1)
  expect(result.orders).toEqual([{ ...open, chainId: robinhood }])
  expect(getOpenCowOrders).toHaveBeenCalledTimes(COW_LIMIT_CHAIN_IDS.length)
})

it('keeps active counts scoped to the wallet while browsing history', async () => {
  const open = await historyOrder()
  vi.mocked(getCowOrdersPage).mockResolvedValue({
    orders: [],
    nextOffset: undefined,
  })
  vi.mocked(getOpenCowOrders).mockImplementation(
    async ({ chainId, owner: address }) =>
      address === owner.address && chainId === ethereum ? [open] : [],
  )
  const props = {
    network: robinhood,
    showOpen: false,
    networkMenuOpen: true,
  } as const
  renderOrders({ ...props, owner: owner.address })
  await vi.waitFor(() => expect(result.openCounts[ethereum]).toBe(1))
  expect(result.orders).toEqual([])
  expect(getCowOrdersPage).toHaveBeenCalledTimes(1)
  renderOrders({ ...props, owner: token0 })
  expect(result.openCounts[ethereum]).toBeUndefined()
  await vi.waitFor(() => expect(result.openCounts.All).toBe(0))
  renderOrders(props)
  expect(result.openCounts).toEqual({})
  expect(getOpenCowOrders).toHaveBeenCalledTimes(COW_LIMIT_CHAIN_IDS.length * 2)
})

it('keeps healthy chains visible and retries only the failed order book', async () => {
  const open = await historyOrder()
  let offline = true
  vi.mocked(getOpenCowOrders).mockImplementation(async ({ chainId }) => {
    if (chainId === robinhood && offline) throw new Error('offline')
    return chainId === ethereum || chainId === robinhood ? [open] : []
  })

  renderOrders({ owner: owner.address, network: 'All', showOpen: true })
  await vi.waitFor(() => expect(result.failedChains).toEqual([robinhood]))
  expect(result.openCounts[ethereum]).toBe(1)
  expect(result.openCounts[robinhood]).toBeUndefined()
  expect(result.openCounts.All).toBeUndefined()
  expect(result.orders).toEqual([{ ...open, chainId: ethereum }])
  expect(result.loading).toBe(false)
  offline = false
  vi.mocked(getOpenCowOrders).mockClear()
  act(() => result.retry())
  await vi.waitFor(() => expect(result.orders).toHaveLength(2))
  expect(result.failedChains).toEqual([])
  expect(result.openCount).toBe(2)
  expect(result.openCounts.All).toBe(2)
  expect(getOpenCowOrders).toHaveBeenCalledExactlyOnceWith({
    chainId: robinhood,
    owner: owner.address,
  })
})
