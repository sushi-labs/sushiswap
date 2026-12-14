import { SwitchTokensButton } from '~evm/[chainId]/(trade)/_ui/switch-tokens-button'
import { useSimpleSwapActions } from '~stellar/_common/ui/swap/simple/simple-swap-provider/simple-swap-provider'

export const SimpleSwapSwitchTokensButton = () => {
  const { swapTokens } = useSimpleSwapActions()

  return <SwitchTokensButton onClick={swapTokens} />
}
