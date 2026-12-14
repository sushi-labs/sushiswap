import { StellarChainId } from 'sushi/stellar'
import { SwapAction } from '~evm/[chainId]/(trade)/_ui/swap-action'
import { SimpleSwapWidgetFrame } from '~evm/[chainId]/(trade)/swap/_ui/simple-swap-widget-frame'
import { SimpleSwapExecuteButton } from './simple-swap-execute-button'
import { SimpleSwapSwitchTokensButton } from './simple-swap-switch-tokens-button'
import { SimpleSwapToken0Input } from './simple-swap-token0-input'
import { SimpleSwapToken1Input } from './simple-swap-token1-input'
import { SimpleSwapTradeStats } from './simple-swap-trade-stats'

export const SimpleSwapWidget = () => {
  return (
    <SimpleSwapWidgetFrame chainId={StellarChainId.STELLAR}>
      <SimpleSwapToken0Input />
      <SimpleSwapSwitchTokensButton />
      <div className="flex flex-col">
        <SimpleSwapToken1Input />
        <SwapAction>
          <SimpleSwapExecuteButton />
        </SwapAction>
        <div className="mt-2">
          <SimpleSwapTradeStats />
        </div>
      </div>
    </SimpleSwapWidgetFrame>
  )
}
