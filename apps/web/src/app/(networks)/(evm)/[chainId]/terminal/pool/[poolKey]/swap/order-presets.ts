import type { Amount } from 'sushi'
import type { EvmCurrency } from 'sushi/evm'

export interface OrderPreset {
  label: string
  amount: string | null
}

const PREMIUM_QUOTE_PRESETS = ['0.01', '0.1', '0.5', '1']
const DOLLAR_QUOTE_PRESETS = ['10', '50', '100', '500']
const SELL_SHARES = [25, 50, 75, 100]

/**
 * Buy presets in the quote token. Fractions suit ETH-like quotes; a quote worth
 * under $10 (stablecoins) gets whole-dollar-sized steps instead.
 */
export function buyPresets(quotePriceUsd: number | null): OrderPreset[] {
  const amounts =
    quotePriceUsd !== null && quotePriceUsd < 10
      ? DOLLAR_QUOTE_PRESETS
      : PREMIUM_QUOTE_PRESETS
  return amounts.map((amount) => ({ label: amount, amount }))
}

/** Sell presets as shares of the balance; native balances keep gas headroom. */
export function sellPresets(
  currency: EvmCurrency | undefined,
  balance: Amount<EvmCurrency> | undefined,
): OrderPreset[] {
  const shares =
    currency?.type === 'native'
      ? SELL_SHARES.filter((share) => share < 100)
      : SELL_SHARES
  return shares.map((share) => {
    const amount = balance?.mulHuman(share / 100)
    return {
      label: share === 100 ? 'Max' : `${share}%`,
      amount: amount && amount.amount > 0n ? amount.toString() : null,
    }
  })
}
