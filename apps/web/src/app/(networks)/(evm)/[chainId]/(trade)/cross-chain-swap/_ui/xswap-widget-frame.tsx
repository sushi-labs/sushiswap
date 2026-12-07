import type { ReactNode } from 'react'
import { useUnifiedSwap } from 'src/lib/swap/unified-swap-context'
import { getChainById } from 'sushi'
import { DetailsInteractionTrackerProvider } from '../../_ui/details-interaction-tracker-provider'
import { SwapModeButtons } from '../../_ui/swap-mode-buttons'
import { SwapWidgetCard } from '../../_ui/swap-widget-card'
import { CrossChainSwapSettingsOverlay } from './cross-chain-swap-settings-overlay'
import { XSwapMaintenanceMessage } from './xswap-maintenance-message'

interface XSwapWidgetFrameProps {
  children: ReactNode
}

export function XSwapWidgetFrame({ children }: XSwapWidgetFrameProps) {
  const unified = useUnifiedSwap()
  return (
    <DetailsInteractionTrackerProvider>
      <SwapWidgetCard>
        <div className="flex items-center self-end w-full py-2 gap-1">
          <SwapModeButtons
            chainId={unified?.chainId0}
            activePathname={
              unified
                ? `/${getChainById(unified.chainId0).key}/swap`
                : undefined
            }
          />
          <CrossChainSwapSettingsOverlay />
        </div>
        <XSwapMaintenanceMessage />
        {children}
      </SwapWidgetCard>
    </DetailsInteractionTrackerProvider>
  )
}
