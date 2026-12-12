'use client'

import { type ReactElement, type ReactNode, useMemo } from 'react'
import { useEvmTradeQuote } from 'src/lib/hooks/react-query/trade/use-evm-trade-quote'
import { useTradeWithDirectPool } from 'src/lib/swap/direct-pool'
import { SimpleSwapTradeQuoteContext } from './simple-swap-trade-quote-context'
import { useEvmSimpleSwapTradeParams } from './use-evm-simple-swap-trade-params'

export function EvmSimpleSwapTradeQuoteProvider({
  children,
}: {
  children: ReactNode
}): ReactElement {
  const params = useEvmSimpleSwapTradeParams()
  const aggregator = useEvmTradeQuote(params)
  const quote = useTradeWithDirectPool(params, aggregator, 'quote')
  const value = useMemo(() => ({ namespace: 'evm' as const, quote }), [quote])

  return (
    <SimpleSwapTradeQuoteContext.Provider value={value}>
      {children}
    </SimpleSwapTradeQuoteContext.Provider>
  )
}
