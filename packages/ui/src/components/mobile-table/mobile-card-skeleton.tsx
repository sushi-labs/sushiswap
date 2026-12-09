import classNames from 'classnames'
import type { ReactElement, ReactNode } from 'react'
import { SkeletonCircle, SkeletonText } from '../skeleton'

interface MobileCardSkeletonProps {
  cells?: { id?: string; label?: string; placeholder?: ReactNode }[]
}

export function MobileCardSkeleton({
  cells,
}: MobileCardSkeletonProps = {}): ReactElement {
  return (
    <div
      className={classNames(
        'flex justify-between gap-2 border border-accent bg-secondary p-4 text-xs',
        cells ? 'rounded-2xl' : 'items-center rounded-lg',
      )}
    >
      <div
        className={classNames(
          'grid w-full grid-cols-3',
          cells ? 'gap-x-2' : 'gap-2',
        )}
      >
        {cells
          ? cells.slice(0, 3).map(({ id, label, placeholder }, index) => (
              <div key={id ?? index} className="min-w-0 [&_.ml-auto]:ml-0">
                <div className="text-muted-foreground">{label}</div>
                {placeholder}
              </div>
            ))
          : Array.from({ length: 3 }, (_, index) => (
              <div
                key={index}
                className="col-span-1 flex max-w-[100px] flex-col gap-1"
              >
                <SkeletonText />
                <SkeletonText />
              </div>
            ))}
      </div>

      <SkeletonCircle
        radius={cells ? 26 : 32}
        className={cells ? 'self-center' : undefined}
      />
    </div>
  )
}
