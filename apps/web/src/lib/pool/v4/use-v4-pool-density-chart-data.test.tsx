/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { EvmChainId, EvmToken, TickMath } from 'sushi/evm'
import { zeroHash } from 'viem'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useV4PoolDensityChartData } from './use-v4-pool-density-chart-data'

const { readContracts } = vi.hoisted(() => ({
  readContracts:
    vi.fn<
      (
        config: unknown,
        options: {
          contracts: { functionName: string; args: [string, number] }[]
        },
      ) => Promise<unknown[]>
    >(),
}))
vi.mock('@wagmi/core', () => ({ readContracts }))
vi.mock('wagmi', () => ({ useConfig: () => ({}) }))

const chainId = EvmChainId.ROBINHOOD
const poolId = zeroHash
const token0 = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000001',
  decimals: 18,
  symbol: 'AAA',
  name: 'Token A',
})
const token1 = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000002',
  decimals: 18,
  symbol: 'BBB',
  name: 'Token B',
})
const slot0Key = ['useV4PoolSlot0', { chainId, poolId }]
const ticksKey = ['useV4PoolTicks', { chainId, poolId }]

let root: Root
let client: QueryClient
let chart: ReturnType<typeof useV4PoolDensityChartData>

function Probe({ scope }: { scope: 'range' | 'depth' }): null {
  chart = useV4PoolDensityChartData({ chainId, poolId, token0, token1, scope })
  return null
}

async function renderChart(scope: 'range' | 'depth' = 'range'): Promise<void> {
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <Probe scope={scope} />
      </QueryClientProvider>,
    )
  })
  await act(async () => {
    await client.getQueryCache().find({ queryKey: ticksKey, type: 'active' })
      ?.promise
    // React Query schedules observer notifications on the next tick.
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  expect(chart.series).toBeDefined()
}

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

beforeEach(() => {
  root = createRoot(document.createElement('div'))
  client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  })
  client.setQueryData(slot0Key, {
    tick: -1,
    sqrtPriceX96: TickMath.getSqrtRatioAtTick(-1),
    tickSpacing: 1,
    liquidity: 123n,
    isInitialized: true,
  })
  readContracts.mockReset()
  readContracts.mockImplementation(async (_config, { contracts }) =>
    contracts.map(({ functionName, args: [, word] }) => {
      const isPopulated = word === -8 || word === 6
      if (functionName === 'getPoolBitmapInfo') return isPopulated ? 1n : 0n
      return isPopulated
        ? [{ tick: word * 256, liquidityNet: word < 0 ? 123n : -123n }]
        : []
    }),
  )
})

afterEach(async () => {
  await act(async () => root.unmount())
  client.clear()
})

it('reads only nearby ticks for the range editor and caches full depth separately', async () => {
  await renderChart()
  expect(readContracts).toHaveBeenCalledTimes(1)
  const rangeCalls = readContracts.mock.calls[0]?.[1].contracts ?? []
  expect(rangeCalls.map(({ functionName }) => functionName)).toEqual(
    Array(11).fill('getPoolBitmapInfo'),
  )
  expect(rangeCalls[0]?.args).toEqual([poolId, -6])
  expect(rangeCalls.at(-1)?.args).toEqual([poolId, 4])

  // A pool can have active liquidity even when both position ticks are outside the window.
  expect(chart.series?.map(({ activeLiquidity }) => activeLiquidity)).toEqual([
    123, 123, 0,
  ])
  const rangeStart = chart.series?.[0]?.price0 ?? 0
  const rangeEnd = chart.series?.at(-1)?.price0 ?? 0

  await renderChart('depth')
  expect(readContracts.mock.calls[1]?.[1].contracts).toHaveLength(6932)
  expect(readContracts.mock.calls[1]?.[1].contracts[0]?.functionName).toBe(
    'getPoolBitmapInfo',
  )
  expect(
    readContracts.mock.calls[2]?.[1].contracts.map(({ args }) => args),
  ).toEqual([
    [poolId, -8],
    [poolId, 6],
  ])
  expect(chart.series?.[0]?.price0).toBeLessThan(rangeStart)
  expect(chart.series?.at(-1)?.price0).toBeGreaterThan(rangeEnd)

  await act(async () => {
    await client.invalidateQueries({ queryKey: ticksKey, refetchType: 'none' })
  })
  const tickQueries = client.getQueryCache().findAll({ queryKey: ticksKey })
  expect(tickQueries).toHaveLength(2)
  expect(tickQueries.every(({ state }) => state.isInvalidated)).toBe(true)
})

it('returns an empty series when the local window has no liquidity', async () => {
  client.setQueryData(slot0Key, (snapshot: object | undefined) => ({
    ...snapshot,
    liquidity: 0n,
  }))
  await renderChart()
  expect(chart.series).toEqual([])
})
