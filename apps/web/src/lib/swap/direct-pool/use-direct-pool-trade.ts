'use client'

import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { getEvmTradeGasCost } from 'src/lib/hooks/react-query/trade/evm-trade-gas-margin'
import type { UseEvmTradeReturn } from 'src/lib/hooks/react-query/trade/types'
import { ZERO } from 'sushi'
import { WNATIVE_ADDRESS } from 'sushi/evm'
import { stringify } from 'viem'
import { usePublicClient } from 'wagmi'
import { usePrices } from '~evm/_common/ui/price-provider/price-provider/use-prices'
import { fetchDirectPoolQuote } from './api'
import {
  type CombinedEvmTradeQueryResult,
  combineEvmTradeQueries,
} from './combine-evm-trade-queries'
import { quoteDirectPool } from './quote-pool'
import { createDirectPoolTrade, type DirectPoolTrade } from './trade-result'
import type { UseDirectPoolTradeParams } from './types'

export function useTradeWithDirectPool(
  params: UseDirectPoolTradeParams,
  aggregator: CombinedEvmTradeQueryResult,
  mode: 'quote' | 'swap',
): CombinedEvmTradeQueryResult {
  const {
    amount,
    directPool,
    enabled,
    fee,
    gasPrice,
    recipient,
    sender,
    slippagePercentage,
    toToken,
  } = params
  const chainId = directPool?.chainId
  const client = usePublicClient({ chainId })
  const wallet =
    mode === 'swap' && sender && recipient && client
      ? { address: sender, recipient, client }
      : undefined
  const active = Boolean(
    enabled &&
      directPool &&
      amount?.gt(ZERO) &&
      toToken &&
      (mode === 'quote' || wallet),
  )
  const { data: prices } = usePrices({ chainId, enabled: active })
  const nativePrice = useMemo(
    () => chainId && prices?.getFraction(WNATIVE_ADDRESS[chainId]),
    [chainId, prices],
  )

  // Price updates only affect gas display. They don't require a new simulation.
  const select = useCallback(
    ({ estimatedGas, ...trade }: DirectPoolTrade): UseEvmTradeReturn => ({
      ...trade,
      ...getEvmTradeGasCost({
        chainId: trade.amountIn.currency.chainId,
        estimatedGas,
        gasPrice,
        nativePrice,
      }),
    }),
    [gasPrice, nativePrice],
  )

  const query = useQuery({
    queryKey: [
      'directPool',
      mode,
      {
        directPool,
        amount,
        toToken,
        fee,
        slippagePercentage,
        sender: wallet?.address,
        recipient: wallet?.recipient,
      },
    ],
    queryFn: async ({ signal }): Promise<DirectPoolTrade> => {
      if (!directPool || !amount || !toToken || (mode === 'swap' && !wallet)) {
        throw new Error('Missing direct pool trade parameters')
      }
      const quote = wallet
        ? await quoteDirectPool(wallet.client, directPool, amount.amount)
        : await fetchDirectPoolQuote(directPool, amount.amount, signal)

      return createDirectPoolTrade({
        route: directPool,
        amountIn: amount,
        toToken,
        quote,
        fee,
        slippagePercentage,
        wallet,
      })
    },
    select,
    enabled: active,
    gcTime: 0,
    refetchInterval: mode === 'quote' ? 2500 : 5000,
    refetchOnWindowFocus: true,
    retry: false,
    queryKeyHashFn: stringify,
  })

  return combineEvmTradeQueries(
    aggregator,
    directPool ? query : undefined,
    mode,
  )
}
