'use client'

import { VALUE_TRANSFER_SUPPORTED_CHAIN_IDS } from 'src/lib/swap/value-transfer/types'
import { isStellarChainId } from 'sushi/stellar'
import { SwapInputLabel } from '../../../_ui/swap-input-label'
import { XSwapCurrencyInput } from '../xswap-currency-input'
import { useXSwapForm } from '../xswap-form-provider'
import { useNearIntentsXSwap } from './xswap-provider'

const networks = VALUE_TRANSFER_SUPPORTED_CHAIN_IDS

export function NearIntentsCrossChainSwapToken0Input() {
  const {
    state: { chainId0, swapAmountString, token0 },
    mutate: { setSwapAmount, setToken0 },
    currenciesByChain,
    isLoadingTokens,
  } = useNearIntentsXSwap()
  const form = useXSwapForm()
  return (
    <XSwapCurrencyInput
      id="swap-from"
      type="INPUT"
      chainId={chainId0}
      onSelect={setToken0}
      value={swapAmountString}
      onChange={setSwapAmount}
      currency={token0}
      loading={isLoadingTokens}
      currencyLoading={isLoadingTokens && !token0}
      allowNative={!isStellarChainId(chainId0)}
      label={<SwapInputLabel chainId={chainId0} type="INPUT" />}
      currencies={currenciesByChain[chainId0]}
      networks={networks}
      selectedNetwork={chainId0}
      onNetworkChange={form.setChainId0}
    />
  )
}
