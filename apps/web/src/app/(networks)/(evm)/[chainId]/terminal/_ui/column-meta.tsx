import { SkeletonBox, SkeletonText } from '@sushiswap/ui'
import type { ColumnMeta } from '@tanstack/react-table'

/** Column meta that right-aligns a numeric column and its header. */
export function endAligned<TData>(): ColumnMeta<TData, unknown> {
  return {
    header: { className: 'text-right' },
    body: {
      className: 'justify-end text-right',
      skeleton: (
        <div className="ml-auto w-16">
          <SkeletonText fontSize="sm" />
        </div>
      ),
    },
  }
}

export function textCellSkeleton<TData>(
  width: number,
): ColumnMeta<TData, unknown> {
  return {
    body: {
      skeleton: (
        <div className="flex h-4 items-center">
          <SkeletonBox className="h-3 max-w-full" style={{ width }} />
        </div>
      ),
    },
  }
}
