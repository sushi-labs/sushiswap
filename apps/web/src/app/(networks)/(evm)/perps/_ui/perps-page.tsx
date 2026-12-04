'use client'
import { useIsMounted } from '@sushiswap/hooks'
import { Splash, useBreakpoint } from '@sushiswap/ui'
import { DesktopLayout } from './desktop'
import { MobileLayout } from './mobile'

export const PerpsPage = () => {
  const { isLg } = useBreakpoint('lg')
  const isMounted = useIsMounted()

  if (!isMounted) return <Splash variant="perps" />

  return (
    <main className="bg-perps-background">
      {isLg ? <DesktopLayout /> : <MobileLayout />}
    </main>
  )
}
