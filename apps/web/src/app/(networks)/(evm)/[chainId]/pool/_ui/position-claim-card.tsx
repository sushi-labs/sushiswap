'use client'

import { Card, SkeletonText } from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import { useAmountUsd } from 'src/lib/hooks/use-amount-usd'
import { type Amount, formatUSD } from 'sushi'
import type { EvmCurrency } from 'sushi/evm'

interface PositionClaimCardProps {
  kind: 'Fees' | 'Rewards'
  totalUsd: number | undefined
  isLoading: boolean
  action?: ReactNode
}

export function PositionClaimCard({
  kind,
  totalUsd,
  isLoading,
  action,
}: PositionClaimCardProps): ReactElement {
  return (
    <Card variant="outline" className="flex min-w-0 flex-col gap-4 p-5">
      <div
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"
        aria-busy={isLoading}
      >
        <h3 className="text-sm text-muted-foreground">Unclaimed {kind}</h3>
        {isLoading ? (
          <SkeletonText className="w-24" fontSize="2xl" />
        ) : (
          <span className="text-2xl font-medium tabular-nums text-primary">
            {totalUsd === undefined ? '—' : formatUSD(totalUsd)}
          </span>
        )}
      </div>
      {action}
    </Card>
  )
}

function useFeeUsd(amount: Amount<EvmCurrency> | undefined): {
  value: number | undefined
  isLoading: boolean
} {
  const isZero = amount?.amount === 0n
  const { data, isLoading } = useAmountUsd({ amount, enabled: !isZero })
  return { value: isZero ? 0 : data, isLoading }
}

export function usePositionFeeValues(
  amount0: Amount<EvmCurrency> | undefined,
  amount1: Amount<EvmCurrency> | undefined,
): {
  totalUsd: number | undefined
  fiatValuesAmounts: readonly [number | undefined, number | undefined]
  isLoading: boolean
} {
  const first = useFeeUsd(amount0)
  const second = useFeeUsd(amount1)
  return {
    totalUsd:
      first.value !== undefined && second.value !== undefined
        ? first.value + second.value
        : undefined,
    fiatValuesAmounts: [first.value, second.value],
    isLoading: first.isLoading || second.isLoading,
  }
}
