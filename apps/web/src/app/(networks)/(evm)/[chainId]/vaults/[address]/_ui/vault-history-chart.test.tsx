/** @vitest-environment jsdom */

import type { EChartsOption } from 'echarts'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { EvmChainId } from 'sushi/evm'
import { expect, it, vi } from 'vitest'
import { VaultAprChart } from './vault-apr-chart'
import {
  VaultHistoryChart,
  type VaultHistoryPoint,
} from './vault-history-chart'

const mocks = vi.hoisted(() => ({
  chart: vi.fn(),
  useAmountUsd: vi.fn(() => ({ data: undefined, isLoading: false })),
  useCurrencyIconColor: vi.fn(),
}))

vi.mock('echarts-for-react/lib/core', () => ({
  default: ({ option }: { option: EChartsOption }) => {
    mocks.chart(option)
    return null
  },
}))
vi.mock('src/lib/hooks/use-amount-usd', () => ({
  useAmountUsd: mocks.useAmountUsd,
}))
vi.mock('src/lib/hooks/use-currency-icon-color', () => ({
  useCurrencyIconColor: mocks.useCurrencyIconColor,
}))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

it.each([
  { metric: 'apr', name: 'Fee APR', type: 'bar' },
  { metric: 'tvl', name: 'Vault TVL', type: 'line' },
] as const)(
  'filters older $metric history and uses token0 color',
  ({ metric, name, type }) => {
    const latest = Date.UTC(2025, 6, 20)
    const history: VaultHistoryPoint[] = [35, 28, 14, 7, 0].map((days) => [
      latest - days * 86_400_000,
      metric === 'apr' ? 0.1 : 1200 + days,
    ])
    const token0 = {
      id: '1:0x0000000000000000000000000000000000000001',
      address: '0x0000000000000000000000000000000000000001',
      chainId: EvmChainId.ETHEREUM,
      decimals: 18,
      name: 'First Token',
      symbol: 'FIRST',
    } as const
    const color = '#3582d6'
    mocks.useCurrencyIconColor.mockReturnValue(color)
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)

    function expectSeries(data: VaultHistoryPoint[]) {
      expect(mocks.chart).toHaveBeenLastCalledWith(
        expect.objectContaining({
          series: [
            expect.objectContaining({
              type,
              data,
              itemStyle: expect.objectContaining({ color }),
            }),
          ],
        }),
      )
    }

    try {
      act(() =>
        root.render(
          metric === 'apr' ? (
            <VaultAprChart apr={0.1} history={history} token0={token0} />
          ) : (
            <VaultHistoryChart
              metric="tvl"
              value={3000}
              history={history}
              token0={token0}
            />
          ),
        ),
      )
      expect(mocks.useCurrencyIconColor).toHaveBeenCalledWith(
        expect.objectContaining({ address: token0.address }),
      )
      expect(mocks.useAmountUsd).toHaveBeenCalledWith({ enabled: false })
      expect(container.textContent).toContain(
        `${name} history through Jul 20, 2025`,
      )
      if (metric === 'tvl') expect(container.textContent).toContain('$3.00K')
      expectSeries(history.slice(2))

      for (const [label, index] of [
        ['7D', 3],
        ['30D', 1],
        ['All', 0],
        ['14D', 2],
      ] as const) {
        const button = Array.from(container.querySelectorAll('button')).find(
          (button) => button.textContent === label,
        )
        if (!button) throw new Error(`Could not find the ${label} toggle`)
        act(() => button.click())
        expectSeries(history.slice(index))
      }
    } finally {
      act(() => root.unmount())
      container.remove()
    }
  },
)
