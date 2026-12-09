import { request } from 'src/lib/request.js'
import { EvmChainId, SUSHISWAP_V4_CL_POOL_MANAGER } from 'sushi/evm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getV4PoolPriceHistory } from './price-history.js'

vi.mock('src/lib/request.js', () => ({ request: vi.fn() }))

const chainId = EvmChainId.ROBINHOOD
const poolId =
  '0xC26C9C2FC915023EF0A8B08C81B0A085D981CE6BB638E5BF54E31D4B69CD004B'
const now = Date.parse('2026-12-08T12:35:00Z') / 1000
const bucket = now - 300
const requestMock = vi.mocked(request)

describe('getV4PoolPriceHistory', () => {
  beforeEach(() => {
    requestMock.mockReset()
    vi.spyOn(Date, 'now').mockReturnValue(now * 1000)
  })

  afterEach(() => vi.restoreAllMocks())

  it('plots candle closes and carries forward the opening price through gaps', async () => {
    requestMock.mockResolvedValueOnce({
      terminal: {
        candles: {
          nodes: [
            { timestamp: bucket, close: 30 },
            { timestamp: bucket - 1800, close: 20 },
          ],
          hasMore: false,
        },
        opening: { nodes: [{ close: 10 }] },
      },
    })

    await expect(
      getV4PoolPriceHistory({ chainId, poolId, period: '1D' }),
    ).resolves.toEqual([
      { timestamp: now - 86_400, price: 10 },
      { timestamp: bucket - 1800, price: 10 },
      { timestamp: bucket - 900, price: 20 },
      { timestamp: bucket, price: 20 },
      { timestamp: now, price: 30 },
    ])
    expect(requestMock.mock.calls[0]?.[0]).toMatchObject({
      variables: {
        pool: `${chainId}:${SUSHISWAP_V4_CL_POOL_MANAGER[chainId]}:${poolId.toLowerCase()}`,
        interval: 'FIFTEEN_MINUTES',
        includeOpening: true,
      },
    })
  })

  it('paginates full history without an artificial opening price', async () => {
    const today = Math.floor(now / 86_400) * 86_400
    requestMock
      .mockResolvedValueOnce({
        terminal: {
          candles: {
            nodes: [{ timestamp: today, close: 30 }],
            hasMore: true,
            endCursor: 'cursor',
          },
        },
      })
      .mockResolvedValueOnce({
        terminal: {
          candles: {
            nodes: [{ timestamp: today - 86_400, close: 20 }],
            hasMore: false,
          },
        },
      })

    await expect(
      getV4PoolPriceHistory({ chainId, poolId, period: 'ALL' }),
    ).resolves.toEqual([
      { timestamp: today, price: 20 },
      { timestamp: now, price: 30 },
    ])
    expect(requestMock.mock.calls[1]?.[0]).toMatchObject({
      variables: { from: null, after: 'cursor', includeOpening: false },
    })
  })
})
