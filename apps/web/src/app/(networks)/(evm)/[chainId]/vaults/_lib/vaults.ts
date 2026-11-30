import type { SmartPoolsV1 } from '@sushiswap/graph-client/data-api'
import {
  isRobinhoodStockToken,
  type RobinhoodStockToken,
} from 'src/lib/robinhood/stock-tokens'
import {
  EvmChainId,
  type EvmCurrency,
  EvmToken,
  getEvmChainById,
  unwrapEvmToken,
} from 'sushi/evm'

export function getVaultsHref(chainId: EvmChainId): string {
  return `/${getEvmChainById(chainId).key}/vaults`
}

export function getVaultHref(
  vault: Pick<SmartPoolsV1[number], 'chainId' | 'address'>,
  action?: 'deposit',
): string {
  const href = `${getVaultsHref(vault.chainId)}/${vault.address}`
  return action ? `${href}?action=${action}` : href
}

export function getVaultStrategyName(vault: { strategy: string }): string {
  return vault.strategy.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
}

export function isRobinhoodVault(vault: { chainId: EvmChainId }): boolean {
  return vault.chainId === EvmChainId.ROBINHOOD
}

export interface VaultIdentity {
  currencies: [EvmCurrency, EvmCurrency]
  isStock: boolean
  pair: string
  strategy: string
  subtitle: string
  title: string
}

export function getVaultIdentity(
  vault: Pick<
    SmartPoolsV1[number],
    'chainId' | 'token0' | 'token1' | 'strategy'
  >,
  stockTokens?: readonly RobinhoodStockToken[],
): VaultIdentity {
  const token0 = unwrapEvmToken(new EvmToken(vault.token0))
  const token1 = unwrapEvmToken(new EvmToken(vault.token1))
  const pair = `${token0.symbol} / ${token1.symbol}`
  const strategy = getVaultStrategyName(vault)
  const stockTokensInPair = isRobinhoodVault(vault)
    ? [vault.token0, vault.token1].filter((token) =>
        isRobinhoodStockToken(token, stockTokens),
      )
    : []
  const stockToken =
    stockTokensInPair.length === 1 ? stockTokensInPair[0] : undefined

  return {
    currencies: [token0, token1],
    isStock: Boolean(stockToken),
    pair,
    strategy,
    title:
      stockToken?.name?.replace(/ • Robinhood Token$/, '') ||
      stockToken?.symbol ||
      pair,
    subtitle: stockToken ? pair : strategy,
  }
}

export function matchesVaultSearch(
  vault: SmartPoolsV1[number],
  search: string,
): boolean {
  const query = search
    .trim()
    .toLowerCase()
    .replace(/\s*\/\s*/g, '/')
  const { token0, token1 } = vault

  return (
    !query ||
    [
      token0.symbol,
      token0.name,
      token1.symbol,
      token1.name,
      `${token0.symbol}/${token1.symbol}`,
      getVaultStrategyName(vault),
      vault.address,
      vault.poolAddress,
    ].some((value) => value?.toLowerCase().includes(query))
  )
}
