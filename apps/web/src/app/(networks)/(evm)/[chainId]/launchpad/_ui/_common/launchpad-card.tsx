import { classNames } from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'

export function LaunchpadCard({
  children,
  className,
  fullHeight = false,
  fullWidth = false,
}: {
  children: ReactNode
  className?: string
  fullHeight?: boolean
  fullWidth?: boolean
}): ReactElement {
  const dimensions = classNames(fullHeight && 'h-full', fullWidth && 'w-full')

  return (
    <div className={classNames('rounded-2xl bg-accent p-px', dimensions)}>
      <div
        className={classNames(
          'rounded-[15px] bg-secondary',
          dimensions,
          className,
        )}
      >
        {children}
      </div>
    </div>
  )
}
