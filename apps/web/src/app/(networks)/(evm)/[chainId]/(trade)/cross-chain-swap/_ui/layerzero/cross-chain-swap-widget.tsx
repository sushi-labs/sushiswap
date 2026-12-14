'use client'

import { getValueTransferCurrencyParam } from 'src/lib/swap/value-transfer/tokens'
import { VALUE_TRANSFER_SUPPORTED_CHAIN_IDS } from 'src/lib/swap/value-transfer/types'
import { Amount } from 'sushi'
import { StellarChainId } from 'sushi/stellar'
import { SwapAction } from '../../../_ui/swap-action'
import { SwapInputLabel } from '../../../_ui/swap-input-label'
import { useNearIntentsXSwap } from '../near-intents/xswap-provider'
import { XSwapCurrencyInput } from '../xswap-currency-input'
import { XSwapSwitchTokensButton } from '../xswap-switch-tokens-button'
import { XSwapWidgetFrame } from '../xswap-widget-frame'
import { LayerZeroTradeButton } from './trade-button'
import { LayerZeroTradeStats } from './trade-stats'
import { useLayerZeroXSwap } from './xswap-provider'

export function LayerZeroCrossChainSwapWidget() {
  const {
    state: { chainId0, chainId1, token0, token1, swapAmountString },
    mutate: {
      setChainId0,
      setChainId1,
      setToken0Param,
      setToken1Param,
      setSwapAmount,
    },
    previewQuote,
    catalog,
  } = useLayerZeroXSwap()
  const { currenciesByChain } = useNearIntentsXSwap()
  const stellarCurrencies = currenciesByChain[StellarChainId.STELLAR]
  const amountOut =
    previewQuote.data && token1
      ? new Amount(token1, previewQuote.data.amountOut).toSignificant(6)
      : ''

  return (
    <XSwapWidgetFrame>
      <XSwapCurrencyInput
        id="swap-from"
        type="INPUT"
        chainId={chainId0}
        currency={token0}
        currencies={
          chainId0 === StellarChainId.STELLAR
            ? { ...stellarCurrencies, ...catalog.currenciesByChain[chainId0] }
            : undefined
        }
        onSelect={(currency) =>
          setToken0Param(getValueTransferCurrencyParam(currency))
        }
        value={swapAmountString}
        onChange={setSwapAmount}
        allowNative
        label={<SwapInputLabel chainId={chainId0} type="INPUT" />}
        networks={VALUE_TRANSFER_SUPPORTED_CHAIN_IDS}
        selectedNetwork={chainId0}
        onNetworkChange={setChainId0}
      />
      <XSwapSwitchTokensButton />
      <div className="flex flex-col">
        <XSwapCurrencyInput
          id="swap-to"
          type="OUTPUT"
          disabled
          chainId={chainId1}
          currency={token1}
          currencies={
            chainId1 === StellarChainId.STELLAR
              ? { ...stellarCurrencies, ...catalog.currenciesByChain[chainId1] }
              : undefined
          }
          onSelect={(currency) =>
            setToken1Param(getValueTransferCurrencyParam(currency))
          }
          value={amountOut}
          loading={previewQuote.isLoading}
          fetching={previewQuote.isFetching}
          disableMaxButton
          allowNative
          label={<SwapInputLabel chainId={chainId1} type="OUTPUT" />}
          networks={VALUE_TRANSFER_SUPPORTED_CHAIN_IDS}
          selectedNetwork={chainId1}
          onNetworkChange={setChainId1}
        />
        <SwapAction>
          <LayerZeroTradeButton />
        </SwapAction>
        <div className="mt-2">
          <LayerZeroTradeStats />
        </div>
      </div>
    </XSwapWidgetFrame>
  )
}
