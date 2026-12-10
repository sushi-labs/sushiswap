import type { MetadataRoute } from 'next'
import { notFound } from 'next/navigation'
import {
  getChainSitemapEntries,
  SITEMAP_CHAIN_IDS_BY_KEY,
} from './_common/chain-sitemap'
import { getLaunchpadSitemapEntries } from './(networks)/(evm)/[chainId]/launchpad/_lib/launchpad-sitemap'

export function generateSitemaps(): { id: string }[] {
  return Array.from(SITEMAP_CHAIN_IDS_BY_KEY.keys(), (id) => ({ id }))
}

export default async function sitemap({
  id,
}: {
  // Next 16 hands the generateSitemaps id over as a promise; interpolating it
  // without awaiting emitted "/[object Promise]/swap" for every network.
  id: Promise<string>
}): Promise<MetadataRoute.Sitemap> {
  const networkKey = await id
  const chainId = SITEMAP_CHAIN_IDS_BY_KEY.get(networkKey)
  if (chainId === undefined) notFound()

  return [
    ...getChainSitemapEntries(chainId),
    ...(await getLaunchpadSitemapEntries(networkKey)),
  ]
}
