'use client'

import { type UseQueryResult, useQuery } from '@tanstack/react-query'
import { EVM_UI_FEE_DECIMAL } from 'src/config'
import type { UseEvmTradeReturn } from 'src/lib/hooks/react-query'
import { ZERO } from 'sushi'
import { type EvmAddress, RED_SNWAPPER_ADDRESS } from 'sushi/evm'
import { type Hex, stringify } from 'viem'
import { usePublicClient } from 'wagmi'
import { encodeDirectPoolSwap } from './encode-swap'
import { isSingletonRoute } from './protocols/singleton'
import { quoteDirectPool } from './quote-pool'
import { createDirectPoolTrade, getDirectPoolAmounts } from './trade-result'
import type { UseDirectPoolTradeParams } from './types'
import { useDirectPoolContext } from './use-direct-pool-context'

export function useDirectPoolTrade(
  params: UseDirectPoolTradeParams,
): UseQueryResult<UseEvmTradeReturn, Error> {
  const {
    amount,
    directPool,
    enabled,
    fee = EVM_UI_FEE_DECIMAL,
    fromToken,
    gasPrice,
    recipient,
    slippagePercentage,
    toToken,
  } = params
  const client = usePublicClient({ chainId: directPool?.chainId })
  const { address, effectiveFee, nativePrice } = useDirectPoolContext(
    params,
    fee,
  )

  return useQuery({
    queryKey: [
      'directPoolTrade',
      {
        address,
        amount,
        directPool,
        effectiveFee,
        fromToken,
        gasPrice,
        nativePrice,
        recipient,
        slippagePercentage,
        toToken,
      },
    ],
    queryFn: async (): Promise<UseEvmTradeReturn> => {
      if (
        !address ||
        !amount ||
        !client ||
        !directPool ||
        !fromToken ||
        !recipient ||
        !toToken
      ) {
        throw new Error('Missing direct pool trade parameters')
      }

      const { chainId: routeChainId } = directPool
      const { amountOut: grossAmountOut } = await quoteDirectPool(
        client,
        directPool,
        amount.amount,
      )
      const { minAmountOut } = getDirectPoolAmounts({
        effectiveFee,
        grossAmountOut,
        slippagePercentage,
        toToken,
      })
      const encoded = encodeDirectPoolSwap({
        amountIn: amount.amount,
        amountOut: grossAmountOut,
        amountOutMin: minAmountOut.amount,
        fee: effectiveFee,
        recipient,
        ...(isSingletonRoute(directPool)
          ? { singleton: directPool }
          : {
              chainId: routeChainId,
              poolAddress: directPool.pool.address,
              fromToken,
              toToken,
            }),
      })
      const estimateGas = client.estimateGas as (parameters: {
        account: EvmAddress
        to: EvmAddress
        data: Hex
        value: bigint
      }) => Promise<bigint>
      const estimatedGas = await estimateGas({
        account: address,
        to: RED_SNWAPPER_ADDRESS[routeChainId],
        data: encoded.data,
        value: encoded.value,
      })
      const tx: NonNullable<UseEvmTradeReturn['tx']> = {
        from: address,
        to: RED_SNWAPPER_ADDRESS[routeChainId],
        data: encoded.data,
        value: encoded.value,
        gas: estimatedGas.toString(),
      }

      return createDirectPoolTrade({
        amount,
        chainId: routeChainId,
        effectiveFee,
        estimatedGas,
        fromToken,
        gasPrice,
        grossAmountOut,
        nativePrice,
        slippagePercentage,
        toToken,
        tx,
      })
    },
    enabled: Boolean(
      enabled &&
        address &&
        directPool &&
        client &&
        amount?.gt(ZERO) &&
        recipient,
    ),
    gcTime: 0,
    refetchInterval: address ? 5000 : false,
    refetchOnWindowFocus: true,
    retry: false,
    queryKeyHashFn: stringify,
  })
}
