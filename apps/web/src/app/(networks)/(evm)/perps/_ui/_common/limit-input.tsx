'use client'
import { Button, classNames, TextField } from '@sushiswap/ui'
import { useCallback, useState, useTransition } from 'react'

export const LimitInput = ({
  currentMidPrice,
  value,
  onChange,
  maxDecimals,
  size = 'default',
}: {
  currentMidPrice: string | null
  value: string
  onChange: (value: string) => void
  maxDecimals: number
  size?: 'sm' | 'default'
}) => {
  const [pending, startTransition] = useTransition()

  const [localValue, setLocalValue] = useState<string>('')

  const _onChange = useCallback(
    (value: string) => {
      setLocalValue(value)
      startTransition(() => {
        onChange(value)
      })
    },
    [onChange],
  )

  const handleSetToCurrentMidPrice = useCallback(() => {
    if (currentMidPrice) {
      setLocalValue(currentMidPrice)
      startTransition(() => {
        onChange(currentMidPrice)
      })
    }
  }, [currentMidPrice, onChange])

  return (
    <div
      className={classNames(
        'w-full border rounded-lg border-[#FFFFFF1A] bg-transparent',
        size === 'sm' ? 'text-sm py-0 px-2' : 'px-4 py-2',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p
          className={classNames(
            'text-[#8f9399] whitespace-nowrap',
            size === 'sm' ? 'text-sm' : 'text-base',
          )}
        >
          Price (USDC)
        </p>
        <div className="flex items-center gap-1 max-h-[35px]">
          <TextField
            type="number"
            variant="naked"
            onValueChange={_onChange}
            value={pending ? localValue : value}
            maxDecimals={maxDecimals}
            className={classNames('!text-lg font-medium text-right')}
          />
          <Button
            appearance="perps"
            size="xs"
            variant="ghost"
            onClick={handleSetToCurrentMidPrice}
          >
            Mid
          </Button>
        </div>
      </div>
    </div>
  )
}
