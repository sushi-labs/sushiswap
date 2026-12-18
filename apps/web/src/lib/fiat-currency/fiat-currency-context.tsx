'use client'

import { useIsMounted, useLocalStorage } from '@sushiswap/hooks'
import {
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useMemo,
} from 'react'
import {
  createFiatFormatter,
  type FiatFormatter,
} from './create-fiat-formatter'
import { type FiatRate, fiatCodeSchema } from './fiat-rates'
import { useFiatRates } from './use-fiat-rates'

interface FiatCurrency {
  currency: string
  selectedCurrency: string
  setCurrency(currency: string): void
  ready: boolean
  rate?: FiatRate
  formatFiat: FiatFormatter
}

const FiatCurrencyContext = createContext<FiatCurrency>({
  currency: 'USD',
  selectedCurrency: 'USD',
  setCurrency: () => {},
  ready: false,
  formatFiat: createFiatFormatter(),
})

export function FiatCurrencyProvider({
  children,
}: {
  children: ReactNode
}): ReactElement {
  const mounted = useIsMounted()
  const [stored, setCurrency] = useLocalStorage<unknown>(
    'sushi.display-currency',
    'USD',
  )
  const selectedCurrency = mounted
    ? (fiatCodeSchema.safeParse(stored).data ?? 'USD')
    : 'USD'
  const { rates, isLoading } = useFiatRates(selectedCurrency !== 'USD')
  const ready = mounted && (selectedCurrency === 'USD' || !isLoading)
  const rate = rates.find((row) => row.quote === selectedCurrency)
  const value = useMemo<FiatCurrency>(
    () => ({
      currency: rate?.quote ?? 'USD',
      selectedCurrency,
      setCurrency,
      ready,
      rate,
      formatFiat: createFiatFormatter(rate),
    }),
    [ready, selectedCurrency, setCurrency, rate],
  )

  return (
    <FiatCurrencyContext.Provider value={value}>
      {children}
    </FiatCurrencyContext.Provider>
  )
}

export function useFiatCurrency(): FiatCurrency {
  return useContext(FiatCurrencyContext)
}
