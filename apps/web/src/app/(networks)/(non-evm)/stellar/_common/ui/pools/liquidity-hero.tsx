import { Button, LinkInternal } from '@sushiswap/ui'
import { Suspense } from 'react'
import {
  LiquidityNavigation,
  LiquidityNavigationFallback,
} from './liquidity-navigation'

export function LiquidityHero({
  activePage,
}: {
  activePage: 'explore' | 'positions'
}): React.JSX.Element {
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
      <div className="flex flex-col md:gap-2">
        <h1 className="text-2xl font-medium md:text-4xl">Liquidity</h1>
        <p className="text-muted-foreground md:text-lg">
          Explore pools and manage your liquidity on Stellar.
        </p>
      </div>
      <div className="md:order-last md:col-span-2">
        <Suspense
          fallback={<LiquidityNavigationFallback activePage={activePage} />}
        >
          <LiquidityNavigation activePage={activePage} />
        </Suspense>
      </div>
      <div className="flex gap-2 md:w-fit">
        <Button asChild className="flex-1 md:flex-none md:px-10">
          <LinkInternal href="/stellar/pool/add">New Position</LinkInternal>
        </Button>
        {activePage === 'explore' ? (
          <Button
            asChild
            variant="secondary"
            className="flex-1 md:flex-none md:px-8"
          >
            <LinkInternal href="/stellar/pool/add">Create Pool</LinkInternal>
          </Button>
        ) : null}
      </div>
    </div>
  )
}
