import type { SmartPoolsV1 } from '@sushiswap/graph-client/data-api'
import { getEvmChainById } from 'sushi/evm'

export function getVaultHref(vault: SmartPoolsV1[number]): string {
  const { key } = getEvmChainById(vault.chainId)
  return `/${key}/pool/v3/${vault.poolAddress}/smart/${vault.address}`
}

export function getVaultStrategyName(vault: SmartPoolsV1[number]): string {
  return vault.strategy.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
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
