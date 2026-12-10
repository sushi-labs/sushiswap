import type { GetLaunchpadTokens } from '@sushiswap/graph-client/data-api'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getLaunchpadSitemapEntries } from './launchpad-sitemap'

const { getLaunchpadTokens } = vi.hoisted(() => ({
  getLaunchpadTokens: vi.fn(),
}))

vi.mock('@sushiswap/graph-client/data-api', () => ({ getLaunchpadTokens }))
vi.mock('next/cache', () => ({
  unstable_cache: (fn: unknown) => fn,
}))

const discoverUrl = 'https://www.sushi.com/robinhood/launchpad'
const createdAt = '2026-07-24T12:00:00.000Z'

function toEdge(id: string, volume: number | null, liquidity: number | null) {
  return {
    node: {
      address: `0x${id.repeat(40)}`,
      chainId: 4663,
      createdAt,
      metadata: { updatedAt: null },
      metrics:
        volume === null && liquidity === null
          ? null
          : {
              asOf: createdAt,
              volumeUsd: { h24: volume },
              currentTvlUsd: liquidity,
            },
    },
  }
}

function getTokenUrl(edge: ReturnType<typeof toEdge>): string {
  return `${discoverUrl}/token/${edge.node.address}`
}

describe('launchpad sitemap', () => {
  beforeEach(() => {
    getLaunchpadTokens.mockReset()
  })

  it('combines both metrics, skips missing values, and stops at the cutoff', async () => {
    const volumeOnly = toEdge('1', 1_500, 200)
    const liquidityOnly = toEdge('2', 100, 20_000)
    const both = toEdge('3', 1_000, 10_000)
    const neither = toEdge('4', 100, 100)
    const missing = toEdge('5', null, null)

    getLaunchpadTokens.mockImplementation(
      async ({ input }: GetLaunchpadTokens) => {
        if (input.sortBy === 'CURRENT_TVL') {
          return {
            edges: [liquidityOnly, both, volumeOnly],
            pageInfo: {
              hasNextPage: true,
              endCursor: 'below-liquidity-cutoff',
            },
          }
        }
        return input.after
          ? {
              edges: [volumeOnly, both, neither],
              pageInfo: { hasNextPage: true, endCursor: 'below-volume-cutoff' },
            }
          : {
              edges: [missing],
              pageInfo: { hasNextPage: true, endCursor: 'volume-page-2' },
            }
      },
    )

    const entries = await getLaunchpadSitemapEntries('robinhood')
    expect(entries.map(({ url }) => url)).toEqual([
      discoverUrl,
      `${discoverUrl}/create`,
      getTokenUrl(volumeOnly),
      getTokenUrl(both),
      getTokenUrl(liquidityOnly),
    ])
    expect(getLaunchpadTokens).toHaveBeenCalledTimes(3)
  })

  it('keeps qualifying tokens from the other metric if one query fails', async () => {
    const liquidityOnly = toEdge('2', 100, 20_000)
    getLaunchpadTokens
      .mockRejectedValueOnce(new Error('Data API unavailable'))
      .mockResolvedValueOnce({
        edges: [liquidityOnly],
        pageInfo: { hasNextPage: false, endCursor: null },
      })

    const entries = await getLaunchpadSitemapEntries('robinhood')
    expect(entries.map(({ url }) => url)).toEqual([
      discoverUrl,
      `${discoverUrl}/create`,
      getTokenUrl(liquidityOnly),
    ])
  })
})
