'use client'

import type { Amount } from 'sushi'
import { EvmChainId, type EvmCurrency, unwrapEvmToken } from 'sushi/evm'
import { useAmountUsd } from './use-amount-usd'
import { useCurrencyIconColor } from './use-currency-icon-color'

interface AllocationAsset {
  amount: Amount<EvmCurrency> | undefined
  currency: EvmCurrency | undefined
  color: string | undefined
  value: number | undefined
  isLoading: boolean
}

export function useAllocationAsset({
  amount,
  currency: token = amount?.currency,
}: {
  amount?: Amount<EvmCurrency>
  currency?: EvmCurrency
}): AllocationAsset {
  const currency =
    token && token.chainId !== EvmChainId.ARC ? unwrapEvmToken(token) : token
  const color = useCurrencyIconColor(currency)
  const isZero = amount?.amount === 0n
  const { data, isLoading } = useAmountUsd({
    amount,
    enabled: Boolean(amount) && !isZero,
  })

  return { amount, currency, color, value: isZero ? 0 : data, isLoading }
}
