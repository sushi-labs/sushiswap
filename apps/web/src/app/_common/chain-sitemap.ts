import { isPoolChainId } from '@sushiswap/graph-client/data-api'
import type { MetadataRoute } from 'next'
import { SUPPORTED_CHAIN_IDS, type SupportedChainId } from 'src/config'
import { getNetworkKey } from 'src/lib/network'
import { isCowLimitChainId } from 'src/lib/swap/cow/chains'
import { isTwapSupportedChainId } from 'src/lib/swap/twap/supported-chain-ids'
import {
  isEvmChainId,
  isMerklChainId,
  isSushiSwapChainId,
  isSushiSwapV2ChainId,
  isSushiSwapV3ChainId,
} from 'sushi/evm'

export const SITEMAP_CHAIN_IDS_BY_KEY = new Map<string, SupportedChainId>(
  SUPPORTED_CHAIN_IDS.map((chainId) => [getNetworkKey(chainId), chainId]),
)

function getChainSitemapPaths(chainId: SupportedChainId): string[] {
  const paths = ['/swap']

  if (!isEvmChainId(chainId)) return paths

  if (isTwapSupportedChainId(chainId)) {
    paths.push('/dca', '/stop-loss', '/take-profit')
  }
  if (isCowLimitChainId(chainId)) paths.push('/limit')

  if (!isPoolChainId(chainId)) return paths

  if (isSushiSwapChainId(chainId)) paths.push('/pool')
  paths.push('/explore/pools')

  const hasV2 = isSushiSwapV2ChainId(chainId)
  if (hasV2) paths.push('/pool/v2/add')

  if (isSushiSwapV3ChainId(chainId)) {
    paths.push('/pool/v3/add')
    if (hasV2) paths.push('/migrate')
    if (isMerklChainId(chainId)) paths.push('/pool/incentivize')
  }

  return paths
}

export function getChainSitemapEntries(
  chainId: SupportedChainId,
): MetadataRoute.Sitemap {
  const networkKey = getNetworkKey(chainId)
  return getChainSitemapPaths(chainId).map((path) => ({
    url: `https://www.sushi.com/${networkKey}${path}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
  }))
}
