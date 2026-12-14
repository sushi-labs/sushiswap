'use client'

import {
  BrowserEvent,
  InterfaceElementName,
  SwapEventName,
  TraceEvent,
} from '@sushiswap/telemetry'
import { SwitchTokensButton } from '../../_ui/switch-tokens-button'
import { useXSwapForm } from './xswap-form-provider'

export function XSwapSwitchTokensButton() {
  const { switchTokens, token0Param, token1Param } = useXSwapForm()
  const disabled = !token0Param || !token1Param

  return (
    <TraceEvent
      events={[BrowserEvent.onClick]}
      name={SwapEventName.XSWAP_TOKENS_REVERSED}
      element={InterfaceElementName.SWAP_TOKENS_REVERSE_ARROW_BUTTON}
    >
      <SwitchTokensButton onClick={switchTokens} disabled={disabled} />
    </TraceEvent>
  )
}
