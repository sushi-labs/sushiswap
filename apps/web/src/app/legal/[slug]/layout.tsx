'use client'

import { BaseProviders } from '@sushiswap/ui'
import { Suspense } from 'react'
import { Header } from '../header'

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <BaseProviders>
      <Suspense fallback={null}>
        <Header />
      </Suspense>
      <Suspense fallback={null}>
        <div className="flex flex-col flex-1">{children}</div>
      </Suspense>
    </BaseProviders>
  )
}
