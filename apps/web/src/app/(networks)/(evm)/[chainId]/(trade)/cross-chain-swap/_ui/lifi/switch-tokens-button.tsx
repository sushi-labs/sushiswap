'use client'

import {
  BrowserEvent,
  InterfaceElementName,
  SwapEventName,
  TraceEvent,
} from '@sushiswap/telemetry'
import { SwitchTokensButton } from '../../../_ui/switch-tokens-button'

import { useLifiXSwap } from './xswap-provider'

export function CrossChainSwapSwitchTokensButton() {
  const {
    mutate: { switchTokens },
  } = useLifiXSwap()

  return (
    <TraceEvent
      events={[BrowserEvent.onClick]}
      name={SwapEventName.XSWAP_TOKENS_REVERSED}
      element={InterfaceElementName.SWAP_TOKENS_REVERSE_ARROW_BUTTON}
    >
      <SwitchTokensButton onClick={switchTokens} />
    </TraceEvent>
  )
}
