import {
  hydratePoolCurrency,
  type V4Position,
} from '@sushiswap/graph-client/data-api'
import { type EvmCurrency, SushiSwapProtocol } from 'sushi/evm'
import type { Hex } from 'viem'
import { getPoolHref } from '../pool-href'

export interface V4PositionFilters {
  poolId?: Hex
  tokenSymbols?: readonly string[]
  hideClosedPositions?: boolean
}

export function filterV4Positions(
  positions: readonly V4Position[],
  { poolId, tokenSymbols, hideClosedPositions = true }: V4PositionFilters,
): V4Position[] {
  const symbols = new Set(
    tokenSymbols?.map((symbol) => symbol.trim().toLowerCase()).filter(Boolean),
  )
  const selectedPoolId = poolId?.toLowerCase()
  return positions.filter(({ liquidity, pool }) => {
    return (
      (!hideClosedPositions || liquidity > 0n) &&
      (!selectedPoolId || pool.poolId.toLowerCase() === selectedPoolId) &&
      (!symbols.size ||
        symbols.has(pool.symbol0.toLowerCase()) ||
        symbols.has(pool.symbol1.toLowerCase()))
    )
  })
}

export function getV4PositionCurrencies({
  chainId,
  pool,
}: V4Position): [EvmCurrency, EvmCurrency] {
  return [
    hydratePoolCurrency({
      chainId,
      address: pool.currency0,
      symbol: pool.symbol0,
      name: pool.symbol0,
      decimals: pool.decimals0,
    }),
    hydratePoolCurrency({
      chainId,
      address: pool.currency1,
      symbol: pool.symbol1,
      name: pool.symbol1,
      decimals: pool.decimals1,
    }),
  ]
}

export function getV4PositionHref(
  position: V4Position,
  fromMyPositions: boolean | 'all',
): string {
  const href = getPoolHref({
    chainId: position.chainId,
    protocol: SushiSwapProtocol.SUSHISWAP_V4,
    address: position.pool.poolId,
  })
  const detail = `${href}/${position.tokenId}`
  if (fromMyPositions === 'all') return `${detail}?from=all-positions`
  return fromMyPositions ? `${detail}?from=positions` : detail
}
