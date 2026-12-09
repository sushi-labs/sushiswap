'use client'

import { Suspense } from 'react'
import {
  COW_LIMIT_CHAIN_IDS,
  type CowLimitChainId,
} from 'src/lib/swap/cow/chains'
import { WNATIVE } from 'sushi/evm'
import { Header } from '../../header'
import { DerivedstateSimpleSwapProvider } from '../../swap/_ui/derivedstate-simple-swap-provider'
import { CowLimitSkeleton } from './cow-limit-skeleton'

export function CowLimitLayout({
  chainId,
  children,
}: {
  chainId: CowLimitChainId
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <>
      <Header chainId={chainId} networks={COW_LIMIT_CHAIN_IDS} />
      <main className="lg:p-4 mt-8 lg:mt-16 mb-[86px]">
        {/* The provider reads search params outside the prerendered shell. */}
        <Suspense fallback={<CowLimitSkeleton />}>
          <DerivedstateSimpleSwapProvider
            chainId={chainId}
            key={chainId}
            token0={WNATIVE[chainId]}
          >
            {children}
          </DerivedstateSimpleSwapProvider>
        </Suspense>
      </main>
    </>
  )
}
