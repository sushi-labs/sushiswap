/** @vitest-environment jsdom */

import { act, type PropsWithChildren } from 'react'
import { createRoot } from 'react-dom/client'
import { formatUSD } from 'sushi'
import { EvmChainId, type SushiSwapV3ChainId } from 'sushi/evm'
import { expect, it, vi } from 'vitest'
import { PositionDataProvider } from './position-data-provider'
import {
  PositionFiltersProvider,
  usePositionFilters,
} from './position-filters-provider'
import { PositionStats } from './position-stats'

const chainId = EvmChainId.ROBINHOOD
const account = '0x0000000000000000000000000000000000000001'
const useV2Positions = vi.fn(({ chainId }: { chainId?: number }) => ({
  data: chainId ? [{ value: 100 }] : undefined,
}))
const useV3Positions = vi.fn(
  ({
    account,
    chainIds,
  }: {
    account?: string
    chainIds: readonly SushiSwapV3ChainId[]
  }) => ({
    data:
      account && chainIds.length === 1
        ? [{ liquidity: 1n, position: { positionUSD: 35, unclaimedUSD: 3 } }]
        : undefined,
  }),
)

vi.mock('next/navigation', () => {
  const params = new URLSearchParams()
  return { useSearchParams: () => params }
})
vi.mock('src/lib/wallet/hooks/use-connection', () => ({
  useConnection: () => ({ address: account, isConnecting: false }),
}))
vi.mock('src/lib/wallet/hooks/use-account', () => ({
  useAccount: () => account,
}))
vi.mock('src/lib/hooks/api/use-sushi-v2-user-positions', () => ({
  useSushiV2UserPositions: (args: Parameters<typeof useV2Positions>[0]) =>
    useV2Positions(args),
}))
vi.mock(
  'src/lib/wagmi/hooks/positions/hooks/use-concentrated-liquidity-positions',
  () => ({
    useConcentratedLiquidityPositions: (
      args: Parameters<typeof useV3Positions>[0],
    ) => useV3Positions(args),
  }),
)
vi.mock('src/lib/pool/v4', async () => ({
  ...(await import('src/lib/pool/v4/v4-position-rows')),
  useV4Positions: () => ({
    data: [
      {
        chainId,
        tokenId: 1n,
        liquidity: 1n,
        amountUSD: 20,
        pendingFees: { amount0: 0n, amount1: 7_000_000n },
        pool: {
          currency0: '0x0000000000000000000000000000000000000000',
          currency1: '0x0000000000000000000000000000000000000002',
          symbol0: 'ETH',
          symbol1: 'USDC',
          decimals0: 18,
          decimals1: 6,
        },
      },
    ],
  }),
}))
vi.mock('~evm/_common/ui/price-provider/price-provider/use-prices', () => ({
  usePrices: () => ({ data: { get: () => 1 } }),
}))
vi.mock('src/lib/hooks/react-query/rewards/use-claimable-rewards', () => ({
  useClaimableRewards: () => ({ data: { 1: { totalRewardsUSD: 12 } } }),
}))
vi.mock('./claim-fees/claimable-fees-dialog', () => ({
  ClaimableFeesDialog: () => null,
}))
vi.mock('./claim-rewards/claimable-rewards-dialog', () => ({
  ClaimableRewardsDialog: () => null,
}))
vi.mock('@sushiswap/ui', () => ({
  Card: ({ children }: PropsWithChildren) => <section>{children}</section>,
  CardContent: ({ children }: PropsWithChildren) => children,
  classNames: (...classes: unknown[]) => classes.filter(Boolean).join(' '),
  SkeletonBox: () => null,
}))

function PositionTabButton() {
  const {
    state: { tab, tabOptions },
    mutate: { setTab },
  } = usePositionFilters()
  const all = tabOptions.find((option) => option.value === 'all')
  return all ? (
    <button type="button" data-selected={tab} onClick={() => setTab(all.value)}>
      {all.label}
    </button>
  ) : null
}

it('keeps the default protocol and combines selected-network positions and fees on All', async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const container = document.createElement('div')
  const root = createRoot(container)

  try {
    await act(() => {
      root.render(
        <PositionFiltersProvider chainId={chainId}>
          <PositionDataProvider chainId={chainId}>
            <PositionTabButton />
            <PositionStats chainId={chainId} />
          </PositionDataProvider>
        </PositionFiltersProvider>,
      )
    })
    const selector = container.querySelector('button')
    expect(selector?.textContent).toBe('All')
    expect(selector?.dataset.selected).toBe('v4')
    expect(useV2Positions).not.toHaveBeenCalledWith({ user: account, chainId })
    expect(useV3Positions.mock.calls.every(([args]) => !args.account)).toBe(
      true,
    )

    useV3Positions.mockClear()
    await act(() => selector?.click())

    expect(useV2Positions).toHaveBeenCalledWith({ user: account, chainId })
    expect(
      useV3Positions.mock.calls
        .map(([args]) => args)
        .filter((args) => args.account),
    ).toEqual([{ account, chainIds: [chainId] }])
    const [positionValue, rewards, fees] = container.querySelectorAll('section')
    expect(positionValue?.textContent).toContain(formatUSD(155))
    expect(rewards?.textContent).toContain(formatUSD(12))
    expect(rewards?.textContent).toContain('Across networks')
    expect(fees?.textContent).toContain(formatUSD(10))
  } finally {
    await act(() => root.unmount())
    localStorage.clear()
  }
})
