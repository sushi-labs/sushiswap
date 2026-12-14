import { SwapAction } from '../../_ui/swap-action'
import { SimpleSwapSwitchTokensButton } from './simple-swap-switch-tokens-button'
import { SimpleSwapTokenNotFoundDialog } from './simple-swap-token-not-found-dialog'
import { SimpleSwapToken0Input } from './simple-swap-token0-input'
import { SimpleSwapToken1Input } from './simple-swap-token1-input'
import { SimpleSwapTradeButton } from './simple-swap-trade-button'
import type { SimpleSwapTradeReviewDialogComponent } from './simple-swap-trade-review-dialog/types'
import { SimpleSwapTradeStats } from './simple-swap-trade-stats'
import { SwapMaintenanceMessage } from './swap-maintenance-message'

export const SimpleSwapWidget = ({
  TradeReviewDialog,
}: {
  TradeReviewDialog: SimpleSwapTradeReviewDialogComponent
}) => {
  return (
    <>
      <SwapMaintenanceMessage />
      <SimpleSwapToken0Input />
      <SimpleSwapSwitchTokensButton />
      <div className="flex flex-col">
        <SimpleSwapToken1Input />
        <SwapAction>
          <SimpleSwapTradeButton TradeReviewDialog={TradeReviewDialog} />
        </SwapAction>
        <div className="mt-2">
          <SimpleSwapTradeStats />
        </div>
      </div>
      <SimpleSwapTokenNotFoundDialog />
    </>
  )
}
