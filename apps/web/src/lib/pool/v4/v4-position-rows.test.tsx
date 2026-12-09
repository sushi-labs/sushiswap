import type { V4Position } from '@sushiswap/graph-client/data-api'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  EvmChainId,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_POSITION_MANAGER,
} from 'sushi/evm'
import { zeroAddress } from 'viem'
import { describe, expect, it, vi } from 'vitest'
import { useV4Positions } from './use-v4-positions'
import {
  filterV4Positions,
  getV4PositionCurrencies,
  getV4PositionHref,
} from './v4-position-rows'

const mocks = vi.hoisted(() => ({
  getV4Positions: vi.fn(),
  useQuery: vi.fn<(options: { queryFn(): Promise<V4Position[]> }) => void>(),
}))

vi.mock('@sushiswap/graph-client/data-api', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@sushiswap/graph-client/data-api')
  >()),
  getV4Positions: mocks.getV4Positions,
}))

vi.mock('@tanstack/react-query', () => ({ useQuery: mocks.useQuery }))

const chainId = EvmChainId.ROBINHOOD
const account = '0x0000000000000000000000000000000000000001'
const otherAccount = '0x0000000000000000000000000000000000000002'
const poolId =
  '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
const otherPoolId =
  '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'

const position: V4Position = {
  id: 'position-42',
  chainId,
  tokenId: 42n,
  positionManager: SUSHISWAP_V4_CL_POSITION_MANAGER[chainId],
  holder: account,
  tickLower: -100,
  tickUpper: 100,
  liquidity: 100n,
  amount0: 1n,
  amount1: 2n,
  amountUSD: 10,
  inRange: true,
  createdAt: 0,
  pendingFees: null,
  pool: {
    poolId,
    poolManager: SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
    currency0: zeroAddress,
    currency1: '0x0000000000000000000000000000000000000003',
    symbol0: 'ETH',
    symbol1: 'USDC',
    decimals0: 18,
    decimals1: 6,
    hooks: zeroAddress,
    parameters: '0x0',
    tickSpacing: 10,
    fee: { __typename: 'TerminalStaticFee', rate: 500 },
  },
}

describe('V4 positions', () => {
  it('filters by tokens, open status, and pool', () => {
    const closed = { ...position, tokenId: 43n, liquidity: 0n }
    const otherPool: V4Position = {
      ...position,
      tokenId: 44n,
      pool: { ...position.pool, poolId: otherPoolId, symbol1: 'USDT' },
    }
    const positions = [position, closed, otherPool]

    expect(filterV4Positions(positions, { tokenSymbols: [' uSdC '] })).toEqual([
      position,
    ])
    expect(
      filterV4Positions(positions, { hideClosedPositions: false, poolId }),
    ).toEqual([position, closed])
  })

  it('hydrates native pairs and links through the pool hash and NFT ID', () => {
    const [native, token] = getV4PositionCurrencies(position)
    const detail = `/robinhood/pool/v4/${poolId}/42`

    expect(native.isNative).toBe(true)
    expect(token.decimals).toBe(6)
    expect(token.symbol).toBe('USDC')
    expect(getV4PositionHref(position, true)).toBe(`${detail}?from=positions`)
    expect(getV4PositionHref(position, false)).toBe(detail)
  })

  it('keeps positions held by the wallet and issued by Sushi on the selected chain', async () => {
    function QueryProbe() {
      useV4Positions({ chainId, account })
      return null
    }

    const closed = { ...position, tokenId: 43n, liquidity: 0n }
    mocks.getV4Positions.mockResolvedValueOnce([
      position,
      closed,
      { ...position, holder: null },
      { ...position, holder: otherAccount },
      { ...position, positionManager: otherAccount },
      { ...position, pool: { ...position.pool, poolManager: otherAccount } },
      { ...position, pool: { ...position.pool, poolId: '0x1' } },
    ])
    renderToStaticMarkup(<QueryProbe />)
    const query = mocks.useQuery.mock.lastCall?.[0]

    await expect(query?.queryFn()).resolves.toEqual([position, closed])
    expect(mocks.getV4Positions).toHaveBeenCalledWith({
      chainId,
      holder: account,
    })
  })
})
