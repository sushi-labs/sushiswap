import {
  classNames,
  SelectIcon,
  SkeletonBox,
  SkeletonCircle,
  SkeletonText,
} from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import { PricePanel } from './price-panel'

interface CurrencyInputSkeletonProps {
  label?: ReactNode
  className?: string
  showTokenDetails?: boolean
}

function CurrencyInputSkeleton({
  label,
  className,
  showTokenDetails = false,
}: CurrencyInputSkeletonProps): ReactElement {
  return (
    <div className={classNames('relative overflow-hidden', className)}>
      {label ? (
        <span className="text-sm text-muted-foreground">{label}</span>
      ) : null}
      <div className="relative flex items-center gap-4 py-1">
        {showTokenDetails ? (
          <div
            className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-field bg-control pl-2 pr-3 dark:border-transparent black:bg-muted"
            aria-hidden="true"
          >
            <SkeletonCircle radius={28} />
            <SkeletonBox className="h-4 w-9" />
            <SelectIcon className="!size-3 text-muted-foreground" />
          </div>
        ) : (
          <SkeletonBox className="w-32 h-11 shrink-0 !rounded-full" />
        )}
        <div className="flex flex-col flex-1 min-w-0 items-end">
          <div className="flex w-full h-10 items-center justify-end">
            <SkeletonBox className="w-2/3 max-w-32 h-8 rounded-lg" />
          </div>
          {showTokenDetails ? (
            <div className="flex h-4 items-center">
              <SkeletonBox className="h-2.5 w-10" />
            </div>
          ) : (
            <PricePanel
              loading={false}
              price={undefined}
              currency={undefined}
              value=""
            />
          )}
        </div>
      </div>
      <div className="w-24 h-6 flex items-center">
        <SkeletonText fontSize="xs" className="w-full" />
      </div>
    </div>
  )
}

export { CurrencyInputSkeleton, type CurrencyInputSkeletonProps }
