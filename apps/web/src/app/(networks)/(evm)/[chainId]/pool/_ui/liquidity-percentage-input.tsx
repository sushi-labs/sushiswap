'use client'

import { Button, Slider } from '@sushiswap/ui'
import type { ReactElement } from 'react'

const percentageOptions = ['25', '50', '75', '100'] as const

export function LiquidityPercentageInput({
  value,
  onChange,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}): ReactElement {
  return (
    <div className="p-3 pb-2 space-y-2 overflow-hidden bg-secondary rounded-2xl border border-accent">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <span className="py-1 text-3xl">{value}%</span>
        <div className="flex flex-wrap items-center gap-2">
          {percentageOptions.map((percentage) => (
            <Button
              key={percentage}
              type="button"
              variant={value === percentage ? 'default' : 'ghost'}
              size="sm"
              disabled={disabled}
              onClick={() => onChange(percentage)}
              testId={`liquidity-${percentage === '100' ? 'max' : percentage}`}
            >
              {percentage === '100' ? 'Max' : `${percentage}%`}
            </Button>
          ))}
        </div>
      </div>
      <div className="px-1 pt-2 pb-3">
        <Slider
          thumbAriaLabel="Liquidity to remove (%)"
          value={[Number(value)]}
          onValueChange={([percentage]) => onChange(String(percentage))}
          min={0}
          max={100}
          step={1}
          disabled={disabled}
        />
      </div>
    </div>
  )
}
