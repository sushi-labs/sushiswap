import { EvmChainId, evmNativeAddress, SUSHI, USDC } from 'sushi/evm'
import { SVM_USDC, SvmChainId } from 'sushi/svm'
import { expect, it } from 'vitest'
import { getPortfolioSellHref } from './get-token-params'

it.each([
  { token: SUSHI[EvmChainId.ETHEREUM], path: '/ethereum/swap' },
  { token: USDC[EvmChainId.BASE], path: '/base/swap' },
  { token: SVM_USDC[SvmChainId.SOLANA], path: '/solana/swap' },
])(
  'puts the default Buy token on the Sell side for $path',
  ({ token, path }) => {
    const href = getPortfolioSellHref(token, false)
    const url = new URL(href ?? '', 'https://sushi.com')

    expect(url.pathname).toBe(path)
    expect(url.searchParams.get('token0')).toBe(token.address)
    expect(url.searchParams.get('token1')).toBe('NATIVE')
  },
)

it.each([
  {
    token: {
      chainId: EvmChainId.POLYGON,
      address: '0x0000000000000000000000000000000000001010',
    },
    sell: 'NATIVE',
  },
  {
    token: { chainId: EvmChainId.ARC, address: evmNativeAddress },
    sell: USDC[EvmChainId.ARC].address,
  },
] as const)(
  'uses the swap widget’s native token identifier for $token.chainId',
  ({ token, sell }) => {
    const href = getPortfolioSellHref(token, false)
    const url = new URL(href ?? '', 'https://sushi.com')

    expect(url.searchParams.get('token0')).toBe(sell)
  },
)
