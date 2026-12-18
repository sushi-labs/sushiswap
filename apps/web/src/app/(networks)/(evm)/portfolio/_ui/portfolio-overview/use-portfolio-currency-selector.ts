import type { GetPortfolioWallet } from '@sushiswap/graph-client/data-api'
import { nanoid } from 'nanoid'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { sendDrilldownLog } from 'src/lib/drilldown-log'
import { useFiatCurrency } from 'src/lib/fiat-currency/fiat-currency-context'
import { getPortfolioUserId } from './get-portfolio-user-id'

function logCurrencyEvent(
  action: 'viewed' | 'opened' | 'changed' | 'used' | 'reset',
  walletId: string | undefined,
  selectedCurrency: string,
  details?:
    | { previous_currency: string }
    | { view_id: string; displayed_currency: string },
): void {
  const fields = {
    action: `portfolio_currency_${action}`,
    wallet_connected: String(!!walletId),
    ...(walletId && { wallet_id: walletId }),
    selected_currency: selectedCurrency,
    ...details,
  }
  void sendDrilldownLog({
    logLevel: 'info',
    dataForLog: {
      location: 'PortfolioCurrencySelector',
      ...fields,
      timestamp: Date.now().toString(),
    },
    extraFields: fields,
  }).catch((error) => {
    console.warn('Failed to log portfolio currency event', error)
  })
}

export function usePortfolioCurrencySelector(
  address: GetPortfolioWallet[keyof GetPortfolioWallet],
  isRestoring: boolean,
): {
  open: boolean
  onOpenChange(open: boolean): void
  onSelect(currency: string): void
} {
  const [open, setOpen] = useState(false)
  const { currency, selectedCurrency, setCurrency, ready } = useFiatCurrency()
  const walletId = address ? getPortfolioUserId(address) : undefined
  const view = useRef<{
    id: string
    walletId: string | undefined
    usingNonUsd: boolean
  } | null>(null)

  useLayoutEffect(() => {
    // Next preserves this page's state and refs across client-side visits.
    return () => {
      view.current = null
      setOpen(false)
    }
  }, [])

  useEffect(() => {
    if (isRestoring || !ready) return

    // A rate retry or a selection can start non-USD use within the same view.
    if (!view.current || view.current.walletId !== walletId) {
      view.current = { id: nanoid(), walletId, usingNonUsd: false }
      logCurrencyEvent('viewed', walletId, selectedCurrency, {
        view_id: view.current.id,
        displayed_currency: currency,
      })
    }
    const usingNonUsd = !!walletId && currency !== 'USD'
    if (usingNonUsd && !view.current.usingNonUsd) {
      logCurrencyEvent('used', walletId, selectedCurrency, {
        view_id: view.current.id,
        displayed_currency: currency,
      })
    }
    view.current.usingNonUsd = usingNonUsd
  }, [isRestoring, ready, walletId, selectedCurrency, currency])

  function onOpenChange(next: boolean): void {
    setOpen(next)
    if (next && !isRestoring) {
      logCurrencyEvent('opened', walletId, selectedCurrency)
    }
  }

  function onSelect(next: string): void {
    setOpen(false)
    if (next === selectedCurrency) return
    setCurrency(next)
    if (isRestoring) return
    const change = { previous_currency: selectedCurrency }
    logCurrencyEvent('changed', walletId, next, change)
    if (walletId && next === 'USD') {
      logCurrencyEvent('reset', walletId, next, change)
    }
  }

  return { open, onOpenChange, onSelect }
}
