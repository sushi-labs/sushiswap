'use client'

import type { ReactElement, ReactNode } from 'react'
import type { SupportedChainId } from 'src/config'
import type { EvmChainId } from 'sushi/evm'
import { DetailsInteractionTrackerProvider } from '../../_ui/details-interaction-tracker-provider'
import {
  type DerivedStateSimpleSwapProviderProps,
  DerivedstateSimpleSwapProvider,
} from './derivedstate-simple-swap-provider'
import { EvmSimpleSwapTradeQuoteProvider } from './evm-simple-swap-trade-quote-provider'
import { EvmSimpleSwapTradeReviewDialog } from './simple-swap-trade-review-dialog/evm-simple-swap-trade-review-dialog'
import { SimpleSwapWidget } from './simple-swap-widget'

export function EvmSimpleSwapRuntime<
  TChainId extends EvmChainId & SupportedChainId,
>({
  chainId,
  children,
  ...swapState
}: Omit<
  DerivedStateSimpleSwapProviderProps<TChainId>,
  'chainId' | 'children'
> & {
  chainId: TChainId
  children?: ReactNode
}): ReactElement {
  return (
    <DerivedstateSimpleSwapProvider {...swapState} chainId={chainId}>
      <EvmSimpleSwapTradeQuoteProvider>
        <DetailsInteractionTrackerProvider>
          {children ?? (
            <SimpleSwapWidget
              TradeReviewDialog={EvmSimpleSwapTradeReviewDialog}
            />
          )}
        </DetailsInteractionTrackerProvider>
      </EvmSimpleSwapTradeQuoteProvider>
    </DerivedstateSimpleSwapProvider>
  )
}
