import { useMemo } from 'react'
import type { SupportedChainId } from 'src/config'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import {
  resolveDirectPool,
  type UseDirectPoolTradeParams,
} from 'src/lib/swap/direct-pool'
import { getEvmSwapFee } from 'src/lib/swap/fee'
import { useCarbonOffset } from 'src/lib/swap/use-carbon-offset'
import { ZERO } from 'sushi'
import { type EvmChainId, isEvmChainId } from 'sushi/evm'
import { useConnection, useGasPrice } from 'wagmi'
import { useDerivedStateSimpleSwap } from './derivedstate-simple-swap-provider'

export function useEvmSimpleSwapTradeParams(
  enabled = true,
): UseDirectPoolTradeParams {
  const { state } = useDerivedStateSimpleSwap<EvmChainId & SupportedChainId>()
  const [slippagePercent] = useSlippageTolerance(
    state.slippageToleranceOptions?.storageKey,
    state.slippageToleranceOptions?.defaultValue,
  )
  const [carbonOffset] = useCarbonOffset()
  const { address: sender } = useConnection()
  const evmChainId = isEvmChainId(state.chainId) ? state.chainId : undefined
  const { data: gasPrice } = useGasPrice({ chainId: evmChainId })

  return useMemo(() => {
    const { token0: fromToken, token1: toToken, recipient } = state
    return {
      chainId: evmChainId,
      fromToken,
      toToken,
      amount: state.swapAmount,
      slippagePercentage: slippagePercent.toString({ fixed: 2 }),
      gasPrice,
      sender,
      recipient,
      fee: getEvmSwapFee({
        fromToken,
        toToken,
        sender,
        recipient,
        fee: state.fee,
      }),
      enabled: Boolean(enabled && state.swapAmount?.gt(ZERO)),
      carbonOffset,
      directPool: resolveDirectPool({
        chainId: evmChainId,
        fromToken,
        toToken,
        directPool: state.directPool,
      }),
    }
  }, [
    state,
    slippagePercent,
    gasPrice,
    carbonOffset,
    enabled,
    evmChainId,
    sender,
  ])
}
