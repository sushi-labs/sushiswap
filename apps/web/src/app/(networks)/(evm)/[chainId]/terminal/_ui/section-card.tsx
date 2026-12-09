import { Card, classNames } from '@sushiswap/ui'
import type { ReactNode } from 'react'

/** Card with a titled header row, shared by the terminal's panels. */
export function SectionCard({
  title,
  action,
  children,
  className,
}: {
  title: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <Card className={classNames('flex flex-col gap-4 p-4', className)}>
      <div className="flex min-h-6 items-center justify-between gap-3">
        <h2 className="font-medium text-primary">{title}</h2>
        {action}
      </div>
      {children}
    </Card>
  )
}
