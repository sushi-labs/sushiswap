import { EvmChainId } from 'sushi/evm'
import { SvmChainId } from 'sushi/svm'
import { describe, expect, it } from 'vitest'
import { GET as getSitemapIndex } from '../sitemap-index.xml/route'
import { getChainSitemapEntries } from './chain-sitemap'

describe('chain sitemaps', () => {
  it('lists the main sitemap and supported networks in the index', async () => {
    const index = await (await getSitemapIndex()).text()

    expect(index).toContain('https://www.sushi.com/sitemap.xml')
    expect(index).toContain('https://www.sushi.com/sitemap/ethereum.xml')
    expect(index).toContain('https://www.sushi.com/stellar/sitemap.xml')
    expect(index).not.toContain('/aptos/sitemap.xml')
    for (const testnet of ['sepolia', 'tatara', 'bokuto']) {
      expect(index).not.toContain(`/sitemap/${testnet}.xml`)
    }
  })

  it('lists the unified swap route for Solana', () => {
    const urls = getChainSitemapEntries(SvmChainId.SOLANA).map(
      (entry) => entry.url,
    )

    expect(urls).toEqual(['https://www.sushi.com/solana/swap'])
  })

  it('lists Blade pools on Mantle at their canonical route', () => {
    const urls = getChainSitemapEntries(EvmChainId.MANTLE).map(
      (entry) => entry.url,
    )

    expect(urls).toEqual([
      'https://www.sushi.com/mantle/swap',
      'https://www.sushi.com/mantle/explore/blade-pools',
    ])
  })

  it('lists limit orders on CoW networks', () => {
    const gnosisUrls = getChainSitemapEntries(EvmChainId.GNOSIS).map(
      (entry) => entry.url,
    )
    const katanaUrls = getChainSitemapEntries(EvmChainId.KATANA).map(
      (entry) => entry.url,
    )

    expect(gnosisUrls).toContain('https://www.sushi.com/gnosis/limit')
    expect(katanaUrls).toContain('https://www.sushi.com/katana/dca')
    expect(katanaUrls).not.toContain('https://www.sushi.com/katana/limit')
  })

  it('keeps supported Ethereum features while dropping invalid routes', () => {
    const paths = getChainSitemapEntries(EvmChainId.ETHEREUM).map(
      (entry) => new URL(entry.url).pathname,
    )

    expect(paths).toEqual(
      expect.arrayContaining([
        '/ethereum/dca',
        '/ethereum/limit',
        '/ethereum/stop-loss',
        '/ethereum/take-profit',
        '/ethereum/explore/pools',
        '/ethereum/pool/v2/add',
        '/ethereum/pool/v3/add',
        '/ethereum/pool/incentivize',
        '/ethereum/migrate',
      ]),
    )
    expect(paths).not.toContain('/ethereum/explore/smart-pools')
    expect(paths).not.toContain('/ethereum/cross-chain-swap')
    expect(paths).not.toContain('/ethereum/pool/v3/fees')
    expect(paths).not.toContain('/ethereum/stake')
    expect(paths).not.toContain('/ethereum/claim')
  })
})
