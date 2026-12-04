'use client'
import { Button, classNames } from '@sushiswap/ui'
import { PerpsCard } from './perps-card'

type DefaultSide = 'base' | 'quote'

interface SideToggleProps<T extends string = DefaultSide> {
  side: T
  setSide: (side: T) => void
  options?: [T, T]
  baseSymbol: string
  quoteSymbol: string
}

export const SideToggle = <T extends string = DefaultSide>({
  side,
  setSide,
  options,
  baseSymbol,
  quoteSymbol,
}: SideToggleProps<T>) => {
  const resolvedOptions = options ?? (['base', 'quote'] as unknown as [T, T])
  const [left, right] = resolvedOptions
  return (
    <PerpsCard className="flex items-center p-0.5" rounded="lg">
      <Button
        appearance="perps"
        size="xs"
        variant={side === left ? 'perps-secondary' : 'ghost'}
        onClick={() => setSide(left)}
        className={classNames(
          'text-xs !min-h-[18px] !h-[18px] !px-1 !rounded-md  border border-transparent',
          side === right ? 'text-perps-muted/40' : '',
        )}
      >
        {baseSymbol}
      </Button>
      <Button
        appearance="perps"
        size="xs"
        variant={side === right ? 'perps-secondary' : 'ghost'}
        onClick={() => setSide(right)}
        className={classNames(
          'text-xs !min-h-[18px] !h-[18px] !px-1 !rounded-md  border border-transparent',
          side === left ? 'text-perps-muted/40' : '',
        )}
      >
        {quoteSymbol}
      </Button>
    </PerpsCard>
  )
}
