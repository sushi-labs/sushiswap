'use client'

import type { CowLimitChainId } from 'src/lib/swap/cow/chains'
import { SwapTokenSelectorContext } from 'src/lib/swap/swap-token-selector-context'
import { CurrencyInput } from 'src/lib/wagmi/components/web3-input/currency'
import { SwapInputLabel } from '../../_ui/swap-input-label'
import { useDerivedStateSimpleSwap } from '../../swap/_ui/derivedstate-simple-swap-provider'
import { SimpleSwapSwitchTokensButton } from '../../swap/_ui/simple-swap-switch-tokens-button'
import { CowEditOptions } from './cow-edit-options'
import { CowExpirySelect } from './cow-expiry-select'
import { CowLimitPriceField } from './cow-limit-price-field'
import { CowLimitTokenSelector } from './cow-limit-token-selector'
import type { CowLimitDraft } from './use-cow-limit-draft'
import type { CowLimitPricing } from './use-cow-limit-price'

export function CowLimitInputs({
  chainId,
  pricing,
  draft,
}: {
  chainId: CowLimitChainId
  pricing: CowLimitPricing
  draft: CowLimitDraft
}): React.JSX.Element {
  const {
    state: { token0, token1, swapAmountString },
    mutate: { setToken0, setToken1, setSwapAmount },
    isToken0Loading,
    isToken1Loading,
  } = useDerivedStateSimpleSwap<CowLimitChainId>()

  const { buyAmountString, setBuyAmount } = pricing
  const { editing, expiry, setExpiry } = draft

  return (
    <SwapTokenSelectorContext.Provider value={CowLimitTokenSelector}>
      <CurrencyInput
        id="cow-sell"
        type="INPUT"
        className="border border-accent p-4 bg-muted rounded-2xl"
        value={swapAmountString}
        onChange={setSwapAmount}
        currency={token0}
        chainId={chainId}
        onSelect={editing ? undefined : setToken0}
        currencyLoading={isToken0Loading}
        label={
          editing ? (
            'Remaining sell amount'
          ) : (
            <SwapInputLabel type="SELL" chainId={chainId} />
          )
        }
      />
      {!editing && <SimpleSwapSwitchTokensButton />}
      <CurrencyInput
        id="cow-buy"
        type="OUTPUT"
        className="border border-accent p-4 bg-muted rounded-2xl"
        value={buyAmountString}
        onChange={setBuyAmount}
        currency={token1}
        chainId={chainId}
        onSelect={editing ? undefined : setToken1}
        currencyLoading={isToken1Loading}
        disableMaxButton
        label={<SwapInputLabel type="BUY" chainId={chainId} />}
      />
      <CowLimitPriceField pricing={pricing} />
      <CowExpirySelect value={expiry} onChange={setExpiry} editing={editing} />
      {editing && (
        <CowEditOptions editing={editing} onStopEditing={draft.stopEditing} />
      )}
    </SwapTokenSelectorContext.Provider>
  )
}
