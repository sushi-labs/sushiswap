import { MobileCardSkeleton } from '@sushiswap/ui'
import type { ColumnDef } from '@tanstack/react-table'
import type { ReactElement } from 'react'

export function MobileRowsSkeleton<T>({
  columns,
  count,
}: {
  columns: ColumnDef<T>[]
  count: number
}): ReactElement {
  const cells = columns.map((column) => ({
    id: column.id,
    label: typeof column.header === 'string' ? column.header : undefined,
    placeholder: column.meta?.body?.skeleton,
  }))

  return (
    <div className="flex flex-col gap-3 pb-3">
      {Array.from({ length: count }, (_, i) => (
        <MobileCardSkeleton key={i} cells={cells} />
      ))}
    </div>
  )
}
