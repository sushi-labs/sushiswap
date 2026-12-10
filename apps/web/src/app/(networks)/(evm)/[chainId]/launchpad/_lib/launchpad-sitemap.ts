import { getLaunchpadTokens } from '@sushiswap/graph-client/data-api'
import type { MetadataRoute } from 'next'
import { unstable_cache } from 'next/cache'
import {
  getEvmChainById,
  LAUNCHPAD_V2_SUPPORTED_CHAIN_IDS,
  type LaunchpadV2ChainId,
} from 'sushi/evm'
import { getLaunchpadProvidersForFilter } from './launchpad-provider'
import {
  getLaunchpadCreateUrl,
  getLaunchpadTokenUrl,
  getLaunchpadUrl,
  LAUNCHPAD_INDEXING_METRICS,
  type LaunchpadIndexingMetric,
  meetsLaunchpadIndexingThreshold,
} from './launchpad-seo'

const SITEMAP_REVALIDATE_SECONDS = 60 * 60
const TOKENS_PER_PAGE = 100
/** Well under the 50k per-sitemap limit, and a bound on each metric scan. */
const MAX_TOKENS = 10_000
const MAX_PAGES = Math.ceil(MAX_TOKENS / TOKENS_PER_PAGE)

interface LaunchpadSitemapToken {
  lastModified: string
  url: string
}

const getCachedLaunchpadSitemapTokens = unstable_cache(
  async (
    chainId: LaunchpadV2ChainId,
    metric: LaunchpadIndexingMetric,
  ): Promise<LaunchpadSitemapToken[]> => {
    const entries: LaunchpadSitemapToken[] = []
    let after: string | undefined

    for (let page = 0; page < MAX_PAGES; page++) {
      const connection = await getLaunchpadTokens({
        input: {
          chainId,
          providers: getLaunchpadProvidersForFilter('all'),
          first: TOKENS_PER_PAGE,
          after,
          sortBy: metric,
          sortDirection: 'DESC',
        },
      })

      for (const { node } of connection.edges) {
        const meetsThreshold = meetsLaunchpadIndexingThreshold(node, metric)
        // Each query is sorted descending by this metric. Skip leading nulls,
        // then stop when the sorted values fall below the indexing threshold.
        if (meetsThreshold === false) return entries
        if (meetsThreshold === null) continue

        entries.push({
          lastModified:
            node.metrics?.asOf || node.metadata.updatedAt || node.createdAt,
          url: getLaunchpadTokenUrl(node),
        })
      }

      const { hasNextPage, endCursor } = connection.pageInfo
      if (!hasNextPage || !endCursor || endCursor === after) break
      after = endCursor
    }

    return entries
  },
  ['launchpad-sitemap-tokens'],
  { revalidate: SITEMAP_REVALIDATE_SECONDS },
)

function getLaunchpadChainIdByKey(
  networkKey: string,
): LaunchpadV2ChainId | undefined {
  return LAUNCHPAD_V2_SUPPORTED_CHAIN_IDS.find(
    (chainId) => getEvmChainById(chainId).key === networkKey,
  )
}

/**
 * Launchpad entries for the per-network sitemap. Empty for every network the
 * launchpad is not deployed on, since the layout 404s on those.
 */
export async function getLaunchpadSitemapEntries(
  networkKey: string,
): Promise<MetadataRoute.Sitemap> {
  const chainId = getLaunchpadChainIdByKey(networkKey)
  if (!chainId) return []

  const entries: MetadataRoute.Sitemap = [
    {
      url: getLaunchpadUrl(chainId),
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.8,
    },
    {
      url: getLaunchpadCreateUrl(chainId),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ]

  const queries = await Promise.allSettled(
    LAUNCHPAD_INDEXING_METRICS.map((metric) =>
      getCachedLaunchpadSitemapTokens(chainId, metric),
    ),
  )
  const tokens = new Map<string, LaunchpadSitemapToken>()
  for (const result of queries) {
    if (result.status === 'fulfilled') {
      for (const token of result.value) tokens.set(token.url, token)
    }
  }

  return [
    ...entries,
    ...Array.from(tokens.values())
      .slice(0, MAX_TOKENS)
      .map((token) => ({
        url: token.url,
        lastModified: new Date(token.lastModified),
        changeFrequency: 'hourly' as const,
        priority: 0.5,
      })),
  ]
}
