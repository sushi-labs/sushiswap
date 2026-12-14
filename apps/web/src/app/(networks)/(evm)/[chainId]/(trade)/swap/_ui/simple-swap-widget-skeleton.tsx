import { SkeletonBox } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { CurrencyInputSkeleton } from 'src/lib/wagmi/components/web3-input/currency/currency-input-skeleton'
import type { ChainId } from 'sushi'
import { StellarChainId } from 'sushi/stellar'
import { SwapInputLabel } from '../../_ui/swap-input-label'
import { SwitchTokensButton } from '../../_ui/switch-tokens-button'
import { SimpleSwapWidgetFrame } from './simple-swap-widget-frame'

function SimpleSwapWidgetSkeleton({
  chainId,
}: {
  chainId?: ChainId
}): ReactElement {
  const isStellar = chainId === StellarChainId.STELLAR

  return (
    <>
      {isStellar && (
        <span className="sr-only" role="status">
          Loading Stellar swap
        </span>
      )}
      <SimpleSwapWidgetFrame chainId={chainId} loading>
        <CurrencyInputSkeleton
          showTokenDetails={isStellar}
          label={
            chainId ? (
              <SwapInputLabel chainId={chainId} type="INPUT" />
            ) : (
              <span className="flex text-xs text-primary">From:</span>
            )
          }
          className="border border-accent p-4 bg-muted rounded-2xl"
        />
        <SwitchTokensButton disabled />
        <div className="flex flex-col">
          <CurrencyInputSkeleton
            showTokenDetails={isStellar}
            label={
              chainId ? (
                <SwapInputLabel chainId={chainId} type="OUTPUT" />
              ) : (
                <span className="flex text-xs text-primary">To:</span>
              )
            }
            className="border border-accent p-4 bg-muted rounded-2xl"
          />
          <SkeletonBox className="mt-4 mb-2 w-full h-[52px] !rounded-full" />
        </div>
      </SimpleSwapWidgetFrame>
    </>
  )
}

export { SimpleSwapWidgetSkeleton }
