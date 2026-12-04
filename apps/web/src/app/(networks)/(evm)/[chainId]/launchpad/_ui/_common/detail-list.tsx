import { classNames } from '@sushiswap/ui'
import type { ReactNode } from 'react'

export interface DetailListItem {
  label: string
  value: ReactNode
}

export function DetailList({
  items,
  variant = 'spaced',
  className,
  valueClassName,
}: {
  items: readonly DetailListItem[]
  variant?: 'bordered' | 'compact' | 'spaced'
  className?: string
  valueClassName?: string
}) {
  return (
    <dl
      className={classNames(
        variant === 'bordered'
          ? 'divide-y divide-accent rounded-xl border border-accent'
          : variant === 'compact'
            ? 'divide-y divide-accent'
            : 'space-y-4',
        className,
      )}
    >
      {items.map(({ label, value }) => (
        <div
          key={label}
          className={classNames(
            'flex justify-between text-sm',
            variant === 'bordered'
              ? 'items-center gap-5 px-4 py-3'
              : variant === 'compact'
                ? 'items-center gap-4 py-2'
                : 'items-start gap-4',
          )}
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd
            className={classNames(
              'text-right font-medium text-primary',
              valueClassName,
            )}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
