'use client'

import { useEffect, useMemo, useRef } from 'react'
import { APPROVE_TAG_SWAP } from 'src/lib/constants'
import { sortDirectPoolTokens } from 'src/lib/swap/direct-pool/protocols/v3'
import { DialogType, useDialog } from 'src/lib/transaction-dialog'
import { CheckerProvider } from 'src/lib/wagmi/systems/checker/provider'
import { Success } from 'src/lib/wagmi/systems/checker/success'
import { EdgeProvider } from 'src/providers/edge-config-provider'
import { EvmNative, EvmToken, type LaunchpadV2ChainId } from 'sushi/evm'
import { DetailsInteractionTrackerProvider } from '~evm/[chainId]/(trade)/_ui/details-interaction-tracker-provider'
import {
  DerivedstateSimpleSwapProvider,
  useDerivedStateSimpleSwap,
} from '~evm/[chainId]/(trade)/swap/_ui/derivedstate-simple-swap-provider'
import { SimpleSwapTradeReviewDialog } from '~evm/[chainId]/(trade)/swap/_ui/simple-swap-trade-review-dialog'
import { EvmSimpleSwapTradeReviewDialog } from '~evm/[chainId]/(trade)/swap/_ui/simple-swap-trade-review-dialog/evm-simple-swap-trade-review-dialog'
import { defaultSwapEdgeConfig } from '~evm/[chainId]/(trade)/swap/swap-edge-config'
import {
  getLaunchpadSwapCurrency,
  LAUNCHPAD_SLIPPAGE_TOLERANCE_OPTIONS,
  LAUNCHPAD_SWAP_FEE,
} from '../../_lib/launchpad-swap'
import type { LaunchpadToken } from '../../types'

export function QuickBuyTradeReview({
  token,
  amount,
  onClose,
}: {
  token: LaunchpadToken
  amount: string
  onClose(): void
}) {
  const nativeCurrency = useMemo(
    () => getLaunchpadSwapCurrency(EvmNative.fromChainId(token.chainId)),
    [token.chainId],
  )
  const launchCurrency = useMemo(
    () =>
      new EvmToken({
        chainId: token.chainId,
        address: token.address,
        decimals: token.decimals,
        symbol: token.symbol,
        name: token.name,
      }),
    [token.address, token.chainId, token.decimals, token.name, token.symbol],
  )

  return (
    <EdgeProvider config={defaultSwapEdgeConfig}>
      <CheckerProvider>
        <DerivedstateSimpleSwapProvider
          chainId={token.chainId}
          token0={nativeCurrency}
          token1={launchCurrency}
          persistToUrl={false}
          fee={LAUNCHPAD_SWAP_FEE}
          slippageToleranceOptions={LAUNCHPAD_SLIPPAGE_TOLERANCE_OPTIONS}
          directPool={{
            deployment: 'sushiswap-v3',
            address: token.pool.address,
            ...sortDirectPoolTokens(
              token.pool.quoteToken.address,
              token.address,
            ),
            feeTier: token.pool.feeTier,
          }}
        >
          <DetailsInteractionTrackerProvider>
            <Success tag={APPROVE_TAG_SWAP}>
              <SimpleSwapTradeReviewDialog
                TradeReviewDialog={EvmSimpleSwapTradeReviewDialog}
                autoConfirm
                variant="perps"
              >
                {() => (
                  <QuickBuyTradeReviewTrigger
                    amount={amount}
                    onClose={onClose}
                  />
                )}
              </SimpleSwapTradeReviewDialog>
            </Success>
          </DetailsInteractionTrackerProvider>
        </DerivedstateSimpleSwapProvider>
      </CheckerProvider>
    </EdgeProvider>
  )
}

function QuickBuyTradeReviewTrigger({
  amount,
  onClose,
}: {
  amount: string
  onClose(): void
}) {
  const {
    mutate: { setSwapAmount },
  } = useDerivedStateSimpleSwap<LaunchpadV2ChainId>()
  const { open: reviewOpen, setOpen: setReviewOpen } = useDialog(
    DialogType.Review,
  )
  const { open: confirmOpen } = useDialog(DialogType.Confirm)
  const openRequestedRef = useRef(false)
  const wasOpenRef = useRef(false)

  useEffect(() => {
    if (openRequestedRef.current) return

    openRequestedRef.current = true
    setSwapAmount(amount)
    setReviewOpen(true)
  }, [amount, setReviewOpen, setSwapAmount])

  useEffect(() => {
    if (reviewOpen || confirmOpen) {
      wasOpenRef.current = true
      return
    }

    if (!wasOpenRef.current) return

    setSwapAmount('')
    onClose()
  }, [confirmOpen, onClose, reviewOpen, setSwapAmount])

  return null
}
