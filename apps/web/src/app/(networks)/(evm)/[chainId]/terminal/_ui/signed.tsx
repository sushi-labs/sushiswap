import { classNames } from '@sushiswap/ui'
import type { ReactNode } from 'react'

/** Colors content by the sign of `value`: gains green, losses red. */
export function Signed({
  value,
  children,
  className,
}: {
  value: number | bigint | null | undefined
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={classNames(
        'tabular-nums',
        value == null || value === 0 || value === 0n
          ? 'text-muted-foreground'
          : value > 0
            ? 'text-green'
            : 'text-red',
        className,
      )}
    >
      {children}
    </span>
  )
}
