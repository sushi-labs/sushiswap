import { Card } from '@sushiswap/ui'
import type { ReactNode } from 'react'

/** Card around a full-width table; mobile rows render as their own cards. */
export function TableCard({ children }: { children: ReactNode }) {
  return (
    <Card
      variant="outline"
      className="overflow-hidden !border-transparent md:!border-accent"
    >
      {children}
    </Card>
  )
}
