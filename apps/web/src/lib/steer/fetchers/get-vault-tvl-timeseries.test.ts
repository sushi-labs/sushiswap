import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getSteerVaultTvlTimeseries,
  type VaultTvlInput,
} from './get-vault-tvl-timeseries'

const vault: VaultTvlInput = {
  chainId: 1,
  address: '0x0000000000000000000000000000000000000001',
  token0: {
    address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
    decimals: 6,
  },
  token1: {
    address: '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2',
    decimals: 18,
  },
}

const first = Date.UTC(2025, 5, 1, 12) / 1000
const second = first + 86_400
const third = second + 86_400
const token0Key = `ethereum:${vault.token0.address}`
const token1Key = `ethereum:${vault.token1.address}`

function snapshot(
  timestamp: number,
  totalAmount0: string,
  totalAmount1: string,
) {
  return {
    vaultAddress: { id: vault.address },
    timestamp: String(timestamp),
    totalAmount0,
    totalAmount1,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('getSteerVaultTvlTimeseries', () => {
  it('prices the latest reserves per day in USD without filling missing prices', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          data: {
            vaultSnapshots: [
              snapshot(third, '250000', '3000000000000000000'),
              snapshot(second, '3000000', '0'),
              snapshot(first, '1500000', '2000000000000000000'),
              snapshot(first - 80, '10000000', '5000000000000000000'),
              {
                ...snapshot(first + 20, '0', '0'),
                vaultAddress: { id: vault.token0.address },
              },
              { ...snapshot(first, '10000000', '0'), timestamp: true },
            ],
          },
        }),
      )
      .mockResolvedValueOnce(
        Response.json({
          coins: {
            [token0Key]: {
              prices: [
                { timestamp: first + 20, price: 2 },
                { timestamp: second, price: 1 },
                { timestamp: third, price: 1 },
              ],
            },
            [token1Key]: {
              prices: [
                { timestamp: first - 30, price: 1500 },
                { timestamp: third - 4 * 3600, price: 1999 },
              ],
            },
            [`base:${vault.token1.address}`]: {
              prices: [{ timestamp: third, price: 1600 }],
            },
          },
        }),
      )
    vi.stubGlobal('fetch', fetchMock)

    expect(await getSteerVaultTvlTimeseries({ vault })).toEqual([
      [first * 1000, 3003],
      [second * 1000, 3],
    ])
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const [url] = fetchMock.mock.calls[1]
    expect(JSON.parse(url.searchParams.get('coins'))).toEqual({
      [token0Key]: [first, second, third],
      [token1Key]: [first, second, third],
    })
  })

  it('rejects an upstream pricing outage so the cache can retry', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          data: { vaultSnapshots: [snapshot(first, '1500000', '0')] },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getSteerVaultTvlTimeseries({ vault })).rejects.toThrow(
      'Historical token prices are unavailable',
    )
  })
})
