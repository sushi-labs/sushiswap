import type { MetadataRoute } from 'next'
import { getChainSitemapEntries } from 'src/app/_common/chain-sitemap'
import { SvmChainId } from 'sushi/svm'

export default function sitemap(): MetadataRoute.Sitemap {
  return getChainSitemapEntries(SvmChainId.SOLANA)
}
