import type { VaultV1 } from '@sushiswap/graph-client/data-api'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { EvmChainId } from 'sushi/evm'
import { describe, expect, it, vi } from 'vitest'
import { SteerPositionDetails } from './steer-position-details'

const { position } = vi.hoisted(() => ({ position: vi.fn() }))
vi.mock('src/lib/steer/hooks', () => ({
  useSteerAccountPosition: position,
}))
vi.mock('src/lib/wagmi/systems/checker/connect', () => ({
  Connect: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('src/lib/hooks', () => ({
  useTokenAmountDollarValues: () => [0, 0],
}))
vi.mock('src/lib/wallet/hooks/use-account', () => ({
  useAccount: () => '0x0000000000000000000000000000000000000001',
}))

const chainId = EvmChainId.ETHEREUM
const vault: VaultV1 = {
  id: `${chainId}:0x0000000000000000000000000000000000000002`,
  address: '0x0000000000000000000000000000000000000002',
  poolAddress: '0x0000000000000000000000000000000000000003',
  chainId,
  token0: {
    id: `${chainId}:0x0000000000000000000000000000000000000004`,
    address: '0x0000000000000000000000000000000000000004',
    chainId,
    name: 'Test Token 0',
    symbol: 'TK0',
    decimals: 18,
  },
  token1: {
    id: `${chainId}:0x0000000000000000000000000000000000000005`,
    address: '0x0000000000000000000000000000000000000005',
    chainId,
    name: 'Test Token 1',
    symbol: 'TK1',
    decimals: 18,
  },
  strategy: 'Test Strategy',
  description: '',
  payloadHash: '0x',
  feeTier: 0,
  performanceFee: 0,
  adjustmentFrequency: 0,
  lastAdjustmentTimestamp: 0,
  lowerTick: 0,
  upperTick: 0,
  apr: 0,
  apr1d: 0,
  apr1w: 0,
  reserve0: 0n,
  reserve0USD: 0,
  reserve1: 0n,
  reserve1USD: 0,
  reserveUSD: 0,
  fees0: 0n,
  fees0USD: 0,
  fees1: 0n,
  fees1USD: 0,
  feesUSD: 0,
  feeApr1d: 0,
  feeAndIncentiveApr1d: 0,
  stakedApr1d: 0,
  stakedAndIncentiveApr1d: 0,
  incentiveApr: 0,
  wasIncentivized: false,
  isIncentivized: false,
  isEnabled: true,
  wasEnabled: true,
  isDeprecated: false,
}

function renderPositionDetails(): string {
  return renderToStaticMarkup(
    <SteerPositionDetails
      vault={vault}
      emptyState="No deposits"
      unavailableState="Position unavailable"
      actions={<button type="button">Remove deposit</button>}
    />,
  )
}

describe('Steer vault position details', () => {
  it('shows the withdrawal action for a position with shares', () => {
    position.mockReturnValue({
      data: {
        steerTokenBalance: 1n,
        token0Balance: 0n,
        token1Balance: 0n,
      },
      isLoading: false,
    })

    expect(renderPositionDetails()).toContain('Remove deposit')
  })

  it('shows the empty state for a zero balance', () => {
    position.mockReturnValue({
      data: {
        steerTokenBalance: 0n,
        token0Balance: 0n,
        token1Balance: 0n,
      },
      isLoading: false,
    })

    expect(renderPositionDetails()).toBe('No deposits')
  })

  it('shows the unavailable state when the position could not be read', () => {
    position.mockReturnValue({ data: undefined, isLoading: false })

    expect(renderPositionDetails()).toBe('Position unavailable')
  })
})
