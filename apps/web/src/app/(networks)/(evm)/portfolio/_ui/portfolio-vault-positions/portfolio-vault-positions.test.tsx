import { renderToStaticMarkup } from 'react-dom/server'
import { useMultiChainSteerVaultPositions } from 'src/lib/steer/hooks/use-multi-chain-steer-vault-positions'
import { Amount } from 'sushi'
import { EvmChainId, EvmToken, SushiSwapProtocol } from 'sushi/evm'
import { expect, it, vi } from 'vitest'
import { PortfolioVaultPositions } from './index'

vi.mock('src/lib/robinhood/use-robinhood-stock-tokens', () => ({
  useRobinhoodStockTokens: () => ({ data: undefined }),
}))
vi.mock('src/lib/steer/hooks/use-multi-chain-steer-vault-positions', () => ({
  useMultiChainSteerVaultPositions: vi.fn(),
}))

const chainId = EvmChainId.BASE
const account = '0x0000000000000000000000000000000000000001'
const vaultAddress = '0x0000000000000000000000000000000000000002'
const token0 = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000003',
  decimals: 18,
  name: 'Wrapped Ether',
  symbol: 'WETH',
})
const token1 = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000004',
  decimals: 6,
  name: 'USD Coin',
  symbol: 'USDC',
})

type PositionsQuery = ReturnType<typeof useMultiChainSteerVaultPositions>

const id = `${chainId}:${vaultAddress}` as const
const position: PositionsQuery['positions'][number] = {
  id,
  address: vaultAddress,
  chainId,
  steerTokenSupply: 2n,
  steerTokenBalance: 1n,
  token0Balance: 5n,
  token1Balance: 5n,
  vault: {
    id,
    address: vaultAddress,
    chainId,
    poolAddress: '0x0000000000000000000000000000000000000005',
    token0: { ...token0, id: `${chainId}:${token0.address}` },
    token1: { ...token1, id: `${chainId}:${token1.address}` },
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
  },
  token0,
  token1,
  token0Amount: new Amount(token0, 5n),
  token1Amount: new Amount(token1, 5n),
  token0AmountUSD: 10,
  token1AmountUSD: 20,
  totalAmountUSD: 30,
  hasCompleteValue: true,
}

it('shows positions while other chains load and waits to show the combined value', () => {
  const query: PositionsQuery = {
    positions: [position],
    isLoading: true,
    isPricing: false,
    isPartial: false,
    hasResults: true,
  }
  vi.mocked(useMultiChainSteerVaultPositions).mockReturnValue(query)

  const pending = renderToStaticMarkup(
    <PortfolioVaultPositions account={account} />,
  )

  expect(pending).toContain('aria-label="Loading vault positions"')
  expect(pending).toContain(`href="/base/vaults/${vaultAddress}"`)
  expect(pending.match(/\$30\.00/g)).toHaveLength(1)

  vi.mocked(useMultiChainSteerVaultPositions).mockReturnValue({
    ...query,
    isLoading: false,
  })

  const settled = renderToStaticMarkup(
    <PortfolioVaultPositions account={account} />,
  )

  expect(settled).not.toContain('aria-label="Loading vault positions"')
  expect(settled.match(/\$30\.00/g)).toHaveLength(2)
})
