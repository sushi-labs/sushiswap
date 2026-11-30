import type { SmartPoolsV1 } from '@sushiswap/graph-client/data-api'
import { renderToStaticMarkup } from 'react-dom/server'
import type { RobinhoodStockToken } from 'src/lib/robinhood/stock-tokens'
import { EvmChainId, SushiSwapProtocol } from 'sushi/evm'
import { describe, expect, it } from 'vitest'
import { VaultCard } from './vault-card'

const chainId = EvmChainId.ROBINHOOD
const stock = {
  id: `${chainId}:0x0000000000000000000000000000000000000001`,
  address: '0x0000000000000000000000000000000000000001',
  chainId,
  decimals: 18,
  name: 'NVIDIA • Robinhood Token',
  symbol: 'NVDA',
} as const
const quote = {
  ...stock,
  id: `${chainId}:0x0000000000000000000000000000000000000002`,
  address: '0x0000000000000000000000000000000000000002',
  name: 'Global Dollar',
  symbol: 'USDG',
} as const
const registry: RobinhoodStockToken[] = [
  {
    tokenSymbol: stock.symbol,
    tokenName: stock.name,
    deployments: [{ chainId, contractAddress: stock.address }],
  },
]
const vault: SmartPoolsV1[number] = {
  id: `${chainId}:0x0000000000000000000000000000000000000003`,
  address: '0x0000000000000000000000000000000000000003',
  poolAddress: '0x0000000000000000000000000000000000000004',
  chainId,
  token0: stock,
  token1: quote,
  protocol: SushiSwapProtocol.SUSHISWAP_V3,
  strategy: 'DynamicRange',
  description: '',
  swapFee: 0.0005,
  liquidityUSD: 5000,
  vaultLiquidityUSD: 1000,
  feeUSD1d: 1,
  feeApr1d: 0.1,
  feeAndIncentiveApr1d: 0.1,
  stakedApr1d: 0.1,
  stakedAndIncentiveApr1d: 0.1,
  incentiveApr: 0,
  wasIncentivized: false,
  isIncentivized: false,
  isEnabled: true,
  wasEnabled: true,
  isDeprecated: false,
}

describe('VaultCard', () => {
  it.each([
    [stock, quote],
    [quote, stock],
  ])(
    'features the verified stock token regardless of pair order',
    (token0, token1) => {
      const html = renderToStaticMarkup(
        <VaultCard
          vault={{ ...vault, token0, token1 }}
          stockTokens={registry}
        />,
      )

      expect(html).toContain('>NVIDIA</a>')
      expect(html).toContain(`>${token0.symbol} / ${token1.symbol}</p>`)
      expect(html).toContain('fill="#CCFF00"')
    },
  )

  it('shows the usual pair on a transparent icon slot without a verified stock', () => {
    const html = renderToStaticMarkup(<VaultCard vault={vault} />)

    expect(html).toContain('>NVDA / USDG</a>')
    expect(
      html.split(`href="/robinhood/vaults/${vault.address}"`),
    ).toHaveLength(2)
    expect(html).toContain(
      'aria-label="View details for NVDA / USDG Dynamic Range"',
    )
    expect(html).toContain(
      `href="/robinhood/vaults/${vault.address}?action=deposit"`,
    )
    expect(html).toContain('>Dynamic Range</p>')
    expect(html).not.toContain('fill="#CCFF00"')
    expect(html).not.toMatch(/\sbg-muted[\s"]/)
  })
})
