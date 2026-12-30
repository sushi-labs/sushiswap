'use client'

import type { ReactElement, ReactNode } from 'react'
import { useSkaleEuropaFaucet } from 'src/lib/hooks/api/use-skale-europa-faucet'

export function SwapWidget({
  children,
}: {
  children: ReactNode
}): ReactElement {
  useSkaleEuropaFaucet()
  return <div className="hidden min-[854px]:block">{children}</div>
}
