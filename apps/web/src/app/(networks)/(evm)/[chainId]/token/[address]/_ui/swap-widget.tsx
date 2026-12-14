import { Card } from '@sushiswap/ui'
import type { FC } from 'react'
import type { SupportedChainId } from 'src/config'
import type { EvmCurrency, EvmToken } from 'sushi/evm'
import { SwapMaintenanceMessage } from '~evm/[chainId]/(trade)/swap/_ui/swap-maintenance-message'
import { DerivedStateSwapWidgetProvider } from './derivedstate-swap-widget-provider'
import { SwapWidgetSettingsOverlay } from './swap-widget-settings-overlay'
import { SwapWidgetSwitchTokensButton } from './swap-widget-switch-tokens-button'
import { SwapWidgetToken0Input } from './swap-widget-token0-input'
import { SwapWidgetToken1Input } from './swap-widget-token1-input'
import { SwapWidgetTradeButton } from './swap-widget-trade-button'

interface SwapWidgetProps {
  token0: EvmCurrency | undefined
  token1: EvmToken
}

export const SwapWidget: FC<SwapWidgetProps> = ({ token0, token1 }) => {
  return (
    <DerivedStateSwapWidgetProvider
      chainId={token1.chainId as SupportedChainId}
      token1={token1}
      token0={token0}
    >
      <Card
        variant="outline"
        className="flex flex-col gap-4 !rounded-3xl p-4 lg:p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Trade tokens</h2>
          <SwapWidgetSettingsOverlay />
        </div>
        <SwapMaintenanceMessage />
        <SwapWidgetToken0Input />
        <SwapWidgetSwitchTokensButton />
        <SwapWidgetToken1Input />
        <SwapWidgetTradeButton />
      </Card>
    </DerivedStateSwapWidgetProvider>
  )
}
