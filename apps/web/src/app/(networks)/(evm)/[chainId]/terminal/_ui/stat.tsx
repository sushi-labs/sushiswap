import { classNames } from '@sushiswap/ui'
import type { ReactNode } from 'react'

export function Stat({
  label,
  children,
  size = 'default',
  align = 'start',
  className,
}: {
  label: ReactNode
  children: ReactNode
  size?: 'default' | 'lg'
  align?: 'start' | 'center' | 'end'
  className?: string
}) {
  return (
    <div
      className={classNames(
        'flex min-w-0 flex-col gap-0.5',
        align === 'center' && 'items-center text-center',
        align === 'end' && 'items-end text-right',
        className,
      )}
    >
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={classNames(
          'truncate font-medium tabular-nums text-primary',
          size === 'lg' ? 'text-xl' : 'text-sm',
        )}
      >
        {children}
      </dd>
    </div>
  )
}
