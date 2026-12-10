import type { RawV3Pool } from '@sushiswap/graph-client/data-api'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { EvmChainId, SushiSwapProtocol } from 'sushi/evm'
import { beforeEach, expect, it, vi } from 'vitest'
import { PoolPageV3 } from './pool-page-v3'

const { usePoolStats } = vi.hoisted(() => ({ usePoolStats: vi.fn() }))

vi.mock(
  'src/lib/hooks/react-query/pools/use-concentrated-liquidity-pool-stats',
  () => ({ useConcentratedLiquidityPoolStats: usePoolStats }),
)
vi.mock('src/lib/hooks/react-query/rewards/use-reward-campaigns', () => ({
  useRewardCampaigns: () => ({}),
}))
vi.mock('src/lib/hooks/use-token-amount-dollar-values', () => ({
  useTokenAmountDollarValues: () => [],
}))
vi.mock(
  'src/lib/wagmi/hooks/pools/hooks/use-concentrated-liquidity-pool-reserves',
  () => ({ useConcentratedLiquidityPoolReserves: () => ({ isLoading: true }) }),
)
vi.mock('~evm/[chainId]/_ui/concentrated-liquidity-provider', () => ({
  ConcentratedLiquidityProvider: ({ children }: { children: ReactNode }) =>
    children,
}))
vi.mock('../../_ui/katana-staking-message', () => ({
  KatanaStakingMessage: () => null,
}))
vi.mock('./pool-reward-distributions-card', () => ({
  PoolRewardDistributionsCard: () => null,
}))
vi.mock('./pool-transactions-v3', () => ({ PoolTransactionsV3: () => null }))
vi.mock('./statistics-chart-v3', () => ({ StatisticsChartsV3: () => null }))

const chainId = EvmChainId.ETHEREUM
const address = '0x0000000000000000000000000000000000000001'
const pool: RawV3Pool = {
  id: `${chainId}:${address}`,
  address,
  chainId,
  name: 'TOKEN0-TOKEN1',
  protocol: SushiSwapProtocol.SUSHISWAP_V3,
  swapFee: 0.003,
  liquidity: 0n,
  reserve0: 0n,
  reserve1: 0n,
  sqrtPrice: 0n,
  tick: 0n,
  token0: {
    address: '0x0000000000000000000000000000000000000002',
    chainId,
    decimals: 18,
    name: 'Token 0',
    symbol: 'TOKEN0',
  },
  token1: {
    address: '0x0000000000000000000000000000000000000003',
    chainId,
    decimals: 18,
    name: 'Token 1',
    symbol: 'TOKEN1',
  },
  liquidityUSD: 123,
  volumeUSD: 56,
  feesUSD: 1.2,
  token0Price: 1,
  token1Price: 1,
  txCount: 1,
  volumeUSD1d: 45,
  feesUSD1d: 0,
  txCount1d: 1,
  liquidityUSD1dChange: 0,
  volumeUSD1dChange: 2,
  feesUSD1dChange: 0,
  txCount1dChange: 0,
  feeApr1d: 0,
  totalApr1d: 0,
  incentiveApr: 0,
  isIncentivized: false,
  wasIncentivized: false,
  hasEnabledSteerVault: false,
  hadEnabledSteerVault: false,
  incentives: [],
}

beforeEach(() => {
  usePoolStats.mockReset()
  usePoolStats.mockReturnValue({})
})

it('renders indexed liquidity, volume, and zero fees before client queries resolve', () => {
  const html = renderToStaticMarkup(<PoolPageV3 pool={pool} />)

  expect(html).toContain('$123.00')
  expect(html).toContain('$45.00')
  expect(html).toContain('$0.00')
  expect(html).not.toContain('NaN')
})

it('uses finite refreshed values and omits unavailable values and changes', () => {
  usePoolStats.mockReturnValue({
    data: {
      liquidityUSD: Infinity,
      volumeUSD1d: 0,
      volumeUSD1dChange: NaN,
      feesUSD1d: NaN,
    },
  })
  const html = renderToStaticMarkup(
    <PoolPageV3 pool={{ ...pool, feesUSD1d: NaN }} />,
  )

  expect(html).toContain('$123.00')
  expect(html).toContain('$0.00')
  expect(html).toContain('—')
  expect(html).not.toContain('$45.00')
  expect(html).not.toContain('(2.00%)')
  expect(html).not.toContain('NaN')
  expect(html).not.toContain('Infinity')
})
