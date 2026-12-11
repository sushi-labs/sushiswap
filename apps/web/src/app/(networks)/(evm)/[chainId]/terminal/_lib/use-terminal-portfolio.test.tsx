/** @vitest-environment jsdom */

import type {
  PortfolioWallet,
  TokenListBalances,
} from '@sushiswap/graph-client/data-api'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { USDG } from 'sushi/evm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  terminalPortfolioQueryKey,
  useTerminalPortfolio,
} from './use-terminal-portfolio'

const { getPortfolioWallet, getTokenListBalances } = vi.hoisted(() => ({
  getPortfolioWallet: vi.fn(),
  getTokenListBalances: vi.fn(),
}))

vi.mock('@sushiswap/graph-client/data-api', () => ({
  getPortfolioWallet,
  getTokenListBalances,
}))

vi.mock('~evm/_common/ui/price-provider/price-provider/use-prices', () => ({
  usePrices: () => ({ data: undefined }),
}))

const chainId = 4663
const address = '0x0000000000000000000000000000000000000001'
const usdg = USDG[chainId]
const balanceToken = {
  id: `${chainId}:${usdg.address}`,
  chainId,
  address: usdg.address,
  decimals: usdg.decimals,
  name: 'Global Dollar',
  symbol: 'USDG',
  balance: '2376009',
  approvalStatus: 'APPROVED',
  approved: true,
  stellarMetadata: null,
} satisfies TokenListBalances<typeof chainId>[number]

let root: Root
let queryClient: QueryClient

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.resetAllMocks()
  root = createRoot(document.createElement('div'))
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})

afterEach(() => {
  act(() => root.unmount())
  queryClient.clear()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function renderPortfolio() {
  let portfolio: ReturnType<typeof useTerminalPortfolio>

  function Harness() {
    portfolio = useTerminalPortfolio(chainId, address)
    return null
  }

  act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Harness />
      </QueryClientProvider>,
    ),
  )

  return () => portfolio
}

async function flushUpdates(): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1)
  })
}

it('retains USDG when valuation is rate limited and refreshes only balances on open and transfer', async () => {
  getPortfolioWallet.mockRejectedValue(new Error('Rate limit exceeded'))
  getTokenListBalances
    .mockResolvedValueOnce([balanceToken])
    .mockResolvedValueOnce([{ ...balanceToken, balance: '2500000' }])
    .mockResolvedValueOnce([{ ...balanceToken, balance: '1000000' }])

  const read = renderPortfolio()
  await flushUpdates()

  expect(read()).toMatchObject({
    isError: false,
    data: {
      totalUSD: null,
      tokens: [{ symbol: 'USDG', balance: '2376009', amountUSD: null }],
    },
  })

  await act(async () => read().refetch({ cancelRefetch: false }))
  await flushUpdates()
  expect(read().data?.tokens[0]?.balance).toBe('2500000')

  await act(() =>
    queryClient.invalidateQueries({
      queryKey: terminalPortfolioQueryKey(chainId, address),
    }),
  )
  await flushUpdates()
  expect(read().data?.tokens[0]?.balance).toBe('1000000')
  expect(getTokenListBalances).toHaveBeenCalledTimes(3)
  expect(getPortfolioWallet).toHaveBeenCalledTimes(1)
})

it('keeps indexed or most recent cached balances visible when the balance query fails', async () => {
  const indexedWallet = {
    status: 'SUCCESS',
    totalUSD: 1,
    amountUSD24Change: null,
    percentageChange24h: null,
    tokens: [
      {
        ...balanceToken,
        balance: '1000000',
        amountUSD: 1,
        amountUSD24Change: null,
        price24hChange: null,
      },
    ],
  } satisfies PortfolioWallet
  getPortfolioWallet.mockResolvedValue(indexedWallet)
  getTokenListBalances
    .mockRejectedValueOnce(new Error('Balance request failed'))
    .mockResolvedValueOnce([balanceToken])
    .mockRejectedValueOnce(new Error('Balance refresh failed'))

  const read = renderPortfolio()
  await flushUpdates()
  expect(read()).toMatchObject({
    isError: true,
    data: { status: 'PARTIAL', tokens: [{ balance: '1000000' }] },
  })

  await act(async () => read().refetch({ cancelRefetch: false }))
  await flushUpdates()
  expect(read()).toMatchObject({
    isError: false,
    data: { status: 'SUCCESS', tokens: [{ balance: '2376009' }] },
  })

  await act(async () => read().refetch({ cancelRefetch: false }))
  await flushUpdates()
  expect(read()).toMatchObject({
    isError: true,
    data: { status: 'PARTIAL', tokens: [{ balance: '2376009' }] },
  })
})
