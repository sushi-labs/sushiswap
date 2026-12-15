'use client'

import {
  BrowserEvent,
  InterfaceElementName,
  SwapEventName,
  TraceEvent,
} from '@sushiswap/telemetry'
import { SwitchTokensButton } from '../../../(trade)/_ui/switch-tokens-button'
import { useDerivedStateSwapWidget } from './derivedstate-swap-widget-provider'

export const SwapWidgetSwitchTokensButton = () => {
  const {
    mutate: { switchTokens },
  } = useDerivedStateSwapWidget()

  return (
    <TraceEvent
      events={[BrowserEvent.onClick]}
      name={SwapEventName.SWAP_TOKENS_REVERSED}
      element={InterfaceElementName.SWAP_TOKENS_REVERSE_ARROW_BUTTON}
    >
      <SwitchTokensButton onClick={switchTokens} />
    </TraceEvent>
  )
}
