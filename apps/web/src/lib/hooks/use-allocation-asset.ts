'use client'

import type { PriceChainId } from 'src/app/(networks)/(evm)/_common/ui/price-provider/price-provider/types'
import type { Amount } from 'sushi'
import { EvmChainId, EvmToken, unwrapEvmToken } from 'sushi/evm'
import { useAmountUsd } from './use-amount-usd'
import { useCurrencyIconColor } from './use-currency-icon-color'

export type AllocationCurrency = CurrencyFor<PriceChainId>

interface AllocationAsset {
  amount: Amount<AllocationCurrency> | undefined
  currency: AllocationCurrency | undefined
  color: string | undefined
  value: number | undefined
  isLoading: boolean
}

export function useAllocationAsset({
  amount,
  currency: token = amount?.currency,
}: {
  amount?: Amount<AllocationCurrency>
  currency?: AllocationCurrency
}): AllocationAsset {
  const currency =
    token instanceof EvmToken && token.chainId !== EvmChainId.ARC
      ? unwrapEvmToken(token)
      : token
  const color = useCurrencyIconColor(currency)
  const isZero = amount?.amount === 0n
  const { data, isLoading } = useAmountUsd({
    amount,
    enabled: Boolean(amount) && !isZero,
  })

  return { amount, currency, color, value: isZero ? 0 : data, isLoading }
}
