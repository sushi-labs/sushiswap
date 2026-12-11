'use client'

import { Button, type ButtonProps, DialogTrigger } from '@sushiswap/ui'
import { type ComponentType, useEffect, useMemo, useState } from 'react'
import { PriceImpactWarning } from 'src/app/(networks)/_ui/price-impact-warning'
import { SlippageWarning } from 'src/app/(networks)/_ui/slippage-warning'
import type { SupportedChainId } from 'src/config'
import { APPROVE_TAG_SWAP } from 'src/lib/constants'
import { usePersistedSlippageError } from 'src/lib/hooks/use-persisted-slippage-error'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import { warningSeverity } from 'src/lib/swap/warning-severity'
import { DialogType, useDialog } from 'src/lib/transaction-dialog'
import { Amounts } from 'src/lib/wagmi/systems/checker/amounts'
import { ApproveERC20 } from 'src/lib/wagmi/systems/checker/approve-erc20'
import {
  Connect,
  type ConnectProps,
} from 'src/lib/wagmi/systems/checker/connect'
import { Guard } from 'src/lib/wagmi/systems/checker/guard'
import { Network } from 'src/lib/wagmi/systems/checker/network'
import { PartialRoute } from 'src/lib/wagmi/systems/checker/partial-route'
import {
  SLIPPAGE_WARNING_THRESHOLD,
  Slippage,
} from 'src/lib/wagmi/systems/checker/slippage'
import { StockTokenRegion } from 'src/lib/wagmi/systems/checker/stock-token-region'
import { Success } from 'src/lib/wagmi/systems/checker/success'
import { ZERO } from 'sushi'
import {
  type EvmChainId,
  isRedSnwapperChainId,
  RED_SNWAPPER_ADDRESS,
} from 'sushi/evm'
import { isSvmChainId, type SvmChainId } from 'sushi/svm'
import {
  useDerivedStateSimpleSwap,
  useSimpleSwapTradeQuote,
} from './derivedstate-simple-swap-provider'
import { SimpleSwapTradeReviewDialog } from './simple-swap-trade-review-dialog'
import type {
  SimpleSwapTradeReviewDialogComponent,
  SimpleSwapTradeReviewDialogVariant,
} from './simple-swap-trade-review-dialog/types'
import { useIsSwapMaintenance } from './use-is-swap-maintenance'

export function SimpleSwapTradeButton({
  TradeReviewDialog,
  ConnectionCheck = Connect,
  variant = 'default',
  size = 'xl',
}: {
  TradeReviewDialog: SimpleSwapTradeReviewDialogComponent
  ConnectionCheck?: ComponentType<ConnectProps>
  variant?: SimpleSwapTradeReviewDialogVariant
  size?: ButtonProps['size']
}) {
  return (
    <SimpleSwapTradeReviewDialog
      TradeReviewDialog={TradeReviewDialog}
      variant={variant}
    >
      {({ error, isSuccess }) => (
        <_SimpleSwapTradeButton
          ConnectionCheck={ConnectionCheck}
          error={error}
          isSuccess={isSuccess}
          variant={variant}
          size={size}
        />
      )}
    </SimpleSwapTradeReviewDialog>
  )
}

interface SimpleSwapTradeButtonProps {
  ConnectionCheck: ComponentType<ConnectProps>
  error: Error | null
  isSuccess: boolean
  variant: SimpleSwapTradeReviewDialogVariant
  size: ButtonProps['size']
}

function _SimpleSwapTradeButton<TChainId extends SupportedChainId>({
  ConnectionCheck,
  error,
  isSuccess,
  variant,
  size,
}: SimpleSwapTradeButtonProps) {
  const { data: maintenance } = useIsSwapMaintenance()
  const { isSlippageError } = usePersistedSlippageError({ isSuccess, error })
  const { data: quote } = useSimpleSwapTradeQuote()
  const { setOpen: setReviewOpen } = useDialog(DialogType.Review)
  const [checked, setChecked] = useState(false)

  const {
    state: {
      swapAmount,
      swapAmountString,
      chainId,
      token0,
      token1,
      slippageToleranceOptions,
    },
    mutate: { setSwapAmount },
  } = useDerivedStateSimpleSwap<TChainId>()
  const [slippagePercent] = useSlippageTolerance(
    slippageToleranceOptions?.storageKey,
    slippageToleranceOptions?.defaultValue,
  )
  const walletNamespace = isSvmChainId(chainId) ? 'svm' : 'evm'
  const buttonVariant = variant === 'perps' ? 'perps-default' : 'default'

  const showPriceImpactWarning = useMemo(() => {
    const priceImpactSeverity = warningSeverity(quote?.priceImpact)
    return priceImpactSeverity > 3
  }, [quote?.priceImpact])

  const showSlippageWarning = useMemo(() => {
    // No slippage setting on SVM chains
    if (isSvmChainId(chainId)) return false

    return !slippagePercent.lt(SLIPPAGE_WARNING_THRESHOLD)
  }, [chainId, slippagePercent])

  // Reset
  useEffect(() => {
    if (checked && !showPriceImpactWarning) {
      setChecked(false)
    }
  }, [showPriceImpactWarning, checked])

  return (
    <>
      <div>
        <Guard
          guardWhen={maintenance}
          guardText="Maintenance in progress"
          variant={buttonVariant}
          size={size}
        >
          <ConnectionCheck
            namespace={walletNamespace}
            variant={buttonVariant}
            size={size}
          >
            <Network chainId={chainId} variant={buttonVariant} size={size}>
              <StockTokenRegion
                token0={token0}
                token1={token1}
                variant={buttonVariant}
                size={size}
              >
                <Amounts
                  chainId={chainId}
                  amount={swapAmount}
                  variant={buttonVariant}
                  size={size}
                >
                  <Slippage
                    text="Swap With High Slippage"
                    slippageTolerance={slippagePercent}
                    size={size}
                  >
                    <ApproveERC20<EvmChainId | SvmChainId>
                      id="approve-erc20"
                      amount={swapAmount}
                      variant={buttonVariant}
                      size={size}
                      contract={
                        isRedSnwapperChainId(chainId)
                          ? RED_SNWAPPER_ADDRESS[chainId]
                          : undefined
                      }
                    >
                      <Success tag={APPROVE_TAG_SWAP}>
                        <PartialRoute
                          trade={quote}
                          setSwapAmount={setSwapAmount}
                          onAccepted={() => setReviewOpen(true)}
                          variant={buttonVariant}
                          size={size}
                        >
                          <DialogTrigger asChild>
                            <Button
                              size={size}
                              variant={buttonVariant}
                              disabled={Boolean(
                                isSlippageError ||
                                  error ||
                                  !quote?.amountOut?.gt(ZERO) ||
                                  quote?.status === 'NoWay' ||
                                  +swapAmountString === 0 ||
                                  (!checked && showPriceImpactWarning),
                              )}
                              color={
                                showPriceImpactWarning || showSlippageWarning
                                  ? 'red'
                                  : 'blue'
                              }
                              fullWidth
                              testId="swap"
                            >
                              {!checked && showPriceImpactWarning
                                ? 'Price impact too high'
                                : quote?.status === 'NoWay'
                                  ? 'No trade found'
                                  : 'Review'}
                            </Button>
                          </DialogTrigger>
                        </PartialRoute>
                      </Success>
                    </ApproveERC20>
                  </Slippage>
                </Amounts>
              </StockTokenRegion>
            </Network>
          </ConnectionCheck>
        </Guard>
      </div>
      {showSlippageWarning && <SlippageWarning className="mt-4" />}
      {showPriceImpactWarning && (
        <PriceImpactWarning
          className="mt-4"
          checked={checked}
          setChecked={setChecked}
        />
      )}
    </>
  )
}
