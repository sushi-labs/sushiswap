'use client'

import { Label, TextField, TextFieldDescription } from '@sushiswap/ui'
import { type ReactElement, useId } from 'react'
import type { EvmCurrency } from 'sushi/evm'

interface PoolStartingPriceProps {
  token0: EvmCurrency | undefined
  token1: EvmCurrency | undefined
  value: string
  onValueChange(value: string): void
}

export function PoolStartingPrice({
  token0,
  token1,
  value,
  onValueChange,
}: PoolStartingPriceProps): ReactElement {
  const id = useId()

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Start price</Label>
      <TextField
        id={id}
        variant="outline"
        value={value}
        onValueChange={onValueChange}
        testdata-id="start-price-input"
        type="number"
        unit={
          token0 && token1 ? `${token1.symbol} per ${token0.symbol}` : undefined
        }
      />
      <TextFieldDescription>
        Your pool needs a starting price somewhere between the min. and max.
        price
      </TextFieldDescription>
    </div>
  )
}
