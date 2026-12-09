'use client'

import { Container, SkeletonBox } from '@sushiswap/ui'
import dynamic from 'next/dynamic'
import { SwapModeButtons } from '../../_ui/swap-mode-buttons'
import { SwapWidgetCard } from '../../_ui/swap-widget-card'
import { OrbsBanner } from '../_ui/orbs-banner'

const LegacyOrders = dynamic(() => import('./legacy-orders'), {
  ssr: false,
  loading: () => <SkeletonBox className="h-[52px] w-full rounded-full" />,
})

export default function LegacyLimitPage(): React.JSX.Element {
  return (
    <Container maxWidth="xl" className="relative">
      <SwapWidgetCard hideHistory>
        <div className="flex items-center py-2">
          <SwapModeButtons />
        </div>
        <h1 className="text-xl font-semibold">Limit (Legacy)</h1>
        <p className="text-sm text-muted-foreground">
          View and cancel your existing Orbs limit orders. New limit orders use
          CoW Protocol. DCA, stop-loss and take-profit orders continue to use
          Orbs.
        </p>
        <LegacyOrders />
        <OrbsBanner />
      </SwapWidgetCard>
    </Container>
  )
}
