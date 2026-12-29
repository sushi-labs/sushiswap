'use client'

import { Tabs, TabsList, TabsTrigger } from '@sushiswap/ui'
import { COW_EXPIRATIONS } from 'src/lib/swap/cow/chains'
import type { CowOrder } from 'src/lib/swap/cow/schema'
import { formatCowDate } from './cow-format'

const expiryTabClassName =
  'h-7 rounded-full border border-accent bg-muted px-2 text-xs hover:text-primary data-[state=active]:bg-control sm:px-3'

// `value` is a duration in seconds, or `keep` for an edited order's expiry.
export function CowExpirySelect({
  value,
  onChange,
  editing,
}: {
  value: string
  onChange(value: string): void
  editing: CowOrder | undefined
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 sm:px-2">
      <span className="text-sm text-muted-foreground">Expiry</span>
      <Tabs value={value} onValueChange={onChange} className="max-w-full">
        <TabsList
          variant={null}
          aria-label="Order expiry"
          className="flex-wrap gap-1 sm:gap-1.5"
        >
          {editing && (
            <TabsTrigger
              variant={null}
              value="keep"
              className={expiryTabClassName}
            >
              Keep {formatCowDate(editing.validTo)}
            </TabsTrigger>
          )}
          {COW_EXPIRATIONS.map((option) => (
            <TabsTrigger
              key={option.seconds}
              variant={null}
              value={String(option.seconds)}
              className={expiryTabClassName}
            >
              {option.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  )
}
