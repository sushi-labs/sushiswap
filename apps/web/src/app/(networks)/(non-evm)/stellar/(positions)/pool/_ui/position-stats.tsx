'use client'

import { useIsMounted } from '@sushiswap/hooks'
import { Card, CardContent } from '@sushiswap/ui'
import { type Amount, formatUSD } from 'sushi'
import { StellarChainId, type StellarToken } from 'sushi/stellar'
import { DataItem } from '~evm/_common/ui/data-item'
import { usePrices } from '~evm/_common/ui/price-provider/price-provider/use-prices'
import { useMyPosition } from '~stellar/_common/lib/hooks/position/use-my-position'
import { useStellarWallet } from '~stellar/providers'

export function PositionStats(): React.JSX.Element {
  const isMounted = useIsMounted()
  const { connectedAddress, isLoading: isWalletLoading } = useStellarWallet()
  const {
    positions,
    isLoading: isPositionsLoading,
    error,
  } = useMyPosition({
    userAddress: connectedAddress,
    excludeDust: true,
  })
  const prices = usePrices({
    chainId: positions.length ? StellarChainId.STELLAR : undefined,
  })
  const isLoading = !isMounted || isWalletLoading || isPositionsLoading

  function formatTotal(amounts: Amount<StellarToken>[]): string | null {
    let total = 0
    for (const amount of amounts) {
      if (amount.amount === 0n) continue
      if (prices.isError) return null
      const price = prices.data?.get(amount.currency.address)
      if (price === undefined || price <= 0 || !Number.isFinite(price)) {
        return null
      }
      total += Number(amount.toString()) * price
    }
    return formatUSD(total)
  }

  const stats = [
    {
      label: 'Total position value',
      value: formatTotal(
        positions.flatMap((p) => [p.principalToken0, p.principalToken1]),
      ),
    },
    { label: 'Total positions', value: positions.length },
    {
      label: 'Total unclaimed fees',
      value: formatTotal(
        positions.flatMap((p) => [p.feesToken0, p.feesToken1]),
      ),
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
      {stats.map(({ label, value }) => (
        <Card
          key={label}
          variant="outline"
          className="sm:last:col-span-2 lg:last:col-span-1"
        >
          <CardContent className="pt-5">
            <DataItem
              label={label}
              value={value ?? '—'}
              isLoading={isLoading || (value === null && prices.isLoading)}
              isError={Boolean(error) || (value === null && prices.isError)}
              subLabel="Stellar"
            />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
