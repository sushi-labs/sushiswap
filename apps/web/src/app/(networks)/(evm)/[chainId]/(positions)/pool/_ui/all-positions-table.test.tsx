/** @vitest-environment jsdom */

import type { V4Position } from '@sushiswap/graph-client/data-api'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import {
  EvmChainId,
  EvmToken,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_POSITION_MANAGER,
  SushiSwapProtocol,
} from 'sushi/evm'
import { zeroAddress } from 'viem'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ConcentratedPositionTableRow } from '~evm/[chainId]/pool/_ui/concentrated-positions-table/columns'
import { AllPositionsTable } from './all-positions-table'

const usePositionData = vi.hoisted(() => vi.fn())

vi.mock('./position-data-provider', () => ({ usePositionData }))
vi.mock('./position-filters-provider', () => ({
  usePositionFilters: () => ({ state: { hideClosedPositions: true } }),
}))
vi.mock('src/app/(networks)/_ui/pools-filters-provider', () => ({
  usePoolFilters: () => ({ tokenSymbols: [] }),
}))
vi.mock('src/lib/wagmi/systems/checker', () => ({}))
vi.mock('~evm/_ui/concentrated-liquidity-collect-all-dialog', () => ({}))
vi.mock(
  '~evm/[chainId]/pool/_ui/concentrated-positions-table/concentrated-positions-table-view',
  () => ({
    ConcentratedPositionsTableView: ({
      rows,
      isLoading,
    }: {
      rows: ConcentratedPositionTableRow[]
      isLoading: boolean
    }) =>
      isLoading ? null : (
        <table>
          <tbody>
            {rows.map(({ protocol, href, positionUSD, feesUSD }) => (
              <tr key={href} data-protocol={protocol}>
                <td>
                  <a href={href}>{positionUSD}</a>
                </td>
                <td>{feesUSD}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ),
  }),
)

const chainId = EvmChainId.ROBINHOOD
const poolAddress = '0x0000000000000000000000000000000000000001'
const poolId =
  '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
const token0 = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000002',
  decimals: 18,
  name: 'Token A',
  symbol: 'AAA',
})
const token1 = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000003',
  decimals: 6,
  name: 'Token B',
  symbol: 'BBB',
})
const v2Positions = [
  {
    value: 200,
    pool: {
      chainId,
      id: poolAddress,
      address: poolAddress,
      protocol: SushiSwapProtocol.SUSHISWAP_V2,
      swapFee: 0.003,
      token0,
      token1,
    },
  },
]
const v3Positions = [
  {
    chainId,
    address: poolAddress,
    fee: 3000,
    tokenId: 31n,
    liquidity: 1n,
    pool: { token0, token1 },
    position: { positionUSD: 95, unclaimedUSD: 7 },
  },
]
const v4Position: V4Position = {
  id: '41',
  chainId,
  tokenId: 41n,
  positionManager: SUSHISWAP_V4_CL_POSITION_MANAGER[chainId],
  holder: null,
  tickLower: -10,
  tickUpper: 10,
  liquidity: 1n,
  amount0: 0n,
  amount1: 1n,
  amountUSD: 125,
  inRange: true,
  createdAt: 0,
  pendingFees: { amount0: 0n, amount1: 2_000_000n },
  pool: {
    poolId,
    poolManager: SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
    currency0: token0.address,
    currency1: token1.address,
    symbol0: token0.symbol,
    symbol1: token1.symbol,
    decimals0: token0.decimals,
    decimals1: token1.decimals,
    hooks: zeroAddress,
    parameters: '0x0',
    tickSpacing: 10,
    fee: { __typename: 'TerminalStaticFee', rate: 500 },
  },
}

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

it('keeps available positions visible while loading and combines every version in one table', () => {
  usePositionData.mockReturnValue({ v2Positions, isLoading: true })
  act(() => root.render(<AllPositionsTable chainId={chainId} />))
  expect(container.querySelector('[role="status"]')).not.toBeNull()
  expect(container.querySelectorAll('tbody tr')).toHaveLength(1)
  expect(container.querySelector('a')?.getAttribute('href')).toBe(
    `/robinhood/pool/v2/${poolAddress}/add`,
  )

  usePositionData.mockReturnValue({
    v2Positions,
    v3Positions,
    v4Positions: [v4Position, { ...v4Position, tokenId: 42n, liquidity: 0n }],
    prices: { get: () => 3 },
    isLoading: false,
  })
  act(() => root.render(<AllPositionsTable chainId={chainId} />))
  expect(container.querySelector('[role="status"]')).toBeNull()
  expect(container.querySelectorAll('table')).toHaveLength(1)
  expect(
    Array.from(container.querySelectorAll<HTMLTableRowElement>('tbody tr')).map(
      (row) => [
        row.getAttribute('data-protocol'),
        row.querySelector('a')?.getAttribute('href'),
        ...Array.from(row.cells, (cell) => cell.textContent),
      ],
    ),
  ).toEqual([
    [
      SushiSwapProtocol.SUSHISWAP_V2,
      `/robinhood/pool/v2/${poolAddress}/add`,
      '200',
      '',
    ],
    [
      SushiSwapProtocol.SUSHISWAP_V3,
      `/robinhood/pool/v3/${poolAddress}/31`,
      '95',
      '7',
    ],
    [
      SushiSwapProtocol.SUSHISWAP_V4,
      `/robinhood/pool/v4/${poolId}/41?from=all-positions`,
      '125',
      '6',
    ],
  ])
})
