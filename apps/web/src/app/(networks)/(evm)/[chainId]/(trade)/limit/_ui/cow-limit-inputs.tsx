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

const amountClassName =
  'rounded-2xl border border-field bg-muted p-4 sm:px-5 max-[360px]:[&_input]:!text-lg'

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
      <CowLimitPriceField pricing={pricing} />
      <CurrencyInput
        id="cow-sell"
        type="INPUT"
        className={amountClassName}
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
        className={amountClassName}
        value={buyAmountString}
        onChange={setBuyAmount}
        currency={token1}
        chainId={chainId}
        onSelect={editing ? undefined : setToken1}
        currencyLoading={isToken1Loading}
        disableMaxButton
        label={<SwapInputLabel type="BUY" chainId={chainId} />}
      />
      <CowExpirySelect value={expiry} onChange={setExpiry} editing={editing} />
      {editing && (
        <CowEditOptions editing={editing} onStopEditing={draft.stopEditing} />
      )}
    </SwapTokenSelectorContext.Provider>
  )
}
