'use client'

import {
  BrowserEvent,
  InterfaceElementName,
  SwapEventName,
  TraceEvent,
} from '@sushiswap/telemetry'
import { SwitchTokensButton } from '../../_ui/switch-tokens-button'
import { useDerivedStateSimpleSwap } from '../../swap/_ui/derivedstate-simple-swap-provider'

export const TwapSwitchTokensButton = () => {
  const {
    mutate: { switchTokens },
  } = useDerivedStateSimpleSwap()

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
