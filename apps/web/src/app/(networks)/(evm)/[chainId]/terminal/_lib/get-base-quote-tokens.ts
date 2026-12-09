import type { TerminalDefinition } from '@sushiswap/graph-client/data-api'
import { isEvmAddressEqual } from 'sushi/evm'

type BaseQuote<T> = { base: T; quote: T }
export type OrientPair = <T>(token0: T, token1: T) => BaseQuote<T>

type PoolToken = TerminalDefinition['token0']

export function getBaseQuoteTokens(
  pool: Pick<TerminalDefinition, 'token0' | 'token1' | 'quoteToken'>,
  quoteToken = pool.quoteToken,
): BaseQuote<PoolToken> & { orientPair: OrientPair } {
  const { token0, token1 } = pool
  const isBaseToken0 = isEvmAddressEqual(quoteToken, token1.address)

  function orientPair<T>(slot0: T, slot1: T): BaseQuote<T> {
    return isBaseToken0
      ? { base: slot0, quote: slot1 }
      : { base: slot1, quote: slot0 }
  }

  return { ...orientPair(token0, token1), orientPair }
}
