import { useEvmTrade } from 'src/lib/hooks/react-query/trade/use-evm-trade'
import {
  type CombinedEvmTradeQueryResult,
  useTradeWithDirectPool,
} from 'src/lib/swap/direct-pool'
import { useEvmSimpleSwapTradeParams } from './use-evm-simple-swap-trade-params'

export function useEvmSimpleSwapTrade(
  enabled = true,
): CombinedEvmTradeQueryResult {
  const params = useEvmSimpleSwapTradeParams(enabled)

  if (enabled && !params.chainId) {
    throw new Error('useEvmSimpleSwapTrade is EVM-only')
  }

  const aggregator = useEvmTrade(params)
  return useTradeWithDirectPool(params, aggregator, 'swap')
}
