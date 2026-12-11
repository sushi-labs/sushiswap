'use client'

import { createErrorToast, createToast } from '@sushiswap/notifications'
import {
  SwapEventName,
  sendAnalyticsEvent,
  useTrace,
} from '@sushiswap/telemetry'
import { useCallback, useMemo, useRef, useState } from 'react'
import type { SupportedChainId } from 'src/config'
import {
  APPROVE_TAG_SWAP,
  NativeAddress,
  TOAST_AUTOCLOSE_TIME,
} from 'src/lib/constants'
import { sendDrilldownLog } from 'src/lib/drilldown-log'
import type { UseEvmTradeReturn } from 'src/lib/hooks/react-query'
import { EVM_TRADE_GAS_MARGIN_PERCENT } from 'src/lib/hooks/react-query/trade/evm-trade-gas-margin'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import { logger } from 'src/lib/logger'
import { DialogType, useDialog } from 'src/lib/transaction-dialog'
import { isUserRejectedError } from 'src/lib/wagmi/errors'
import { useApproved } from 'src/lib/wagmi/systems/checker/provider'
import { getRobinhoodTransactionFees } from 'src/lib/wagmi/transactions/get-robinhood-transaction-fees'
import {
  TransactionReceiptRevertedError,
  TransactionReplacedError,
  waitForSuccessfulReceipt,
} from 'src/lib/wagmi/transactions/wait-for-successful-receipt'
import { Amount } from 'sushi'
import {
  addGasMargin,
  type EvmAddress,
  type EvmChainId,
  type EvmCurrency,
  evmNativeAddress,
  getEvmCurrencyAddress,
  isEvmChainId,
} from 'sushi/evm'
import { type SendTransactionReturnType, stringify } from 'viem'
import { useConnection, usePublicClient, useSendTransaction } from 'wagmi'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'
import { usePrices } from '~evm/_common/ui/price-provider/price-provider/use-prices'
import { useDetailsInteractionTracker } from '~evm/[chainId]/(trade)/_ui/details-interaction-tracker-provider'
import { isUnwrapTrade, isWrapTrade } from '../common'
import { useDerivedStateSimpleSwap } from '../derivedstate-simple-swap-provider'
import type { SimpleSwapTradeReviewDialogVariant } from '../simple-swap-trade-review-dialog'
import { useEvmSimpleSwapTrade } from '../use-evm-simple-swap-trade'
import type { UseSimpleSwapTradeReviewBaseReturn } from './use-simple-swap-trade-review'

export type RefreshConfirmedSwapBalances = (
  chainId: EvmChainId,
  account: EvmAddress,
) => void

export function useEvmSimpleSwapTradeReview({
  variant,
  refreshConfirmedBalances,
}: {
  variant: SimpleSwapTradeReviewDialogVariant | undefined
  refreshConfirmedBalances?: RefreshConfirmedSwapBalances
}): UseSimpleSwapTradeReviewBaseReturn {
  const { state: _state } = useDerivedStateSimpleSwap<
    EvmChainId & SupportedChainId
  >()

  const state = isEvmChainId(_state.chainId)
    ? _state
    : {
        chainId: undefined,
        recipient: undefined,
        token0: undefined,
        token1: undefined,
      }

  return useEvmSimpleSwapTradeReviewForState({
    ...state,
    variant,
    refreshConfirmedBalances,
  })
}

function useEvmSimpleSwapTradeReviewForState({
  chainId,
  recipient,
  token0,
  token1,
  variant = 'default',
  refreshConfirmedBalances,
}: {
  chainId: (EvmChainId & SupportedChainId) | undefined
  recipient: EvmAddress | undefined
  token0: EvmCurrency | undefined
  token1: EvmCurrency | undefined
  variant: SimpleSwapTradeReviewDialogVariant | undefined
  refreshConfirmedBalances?: RefreshConfirmedSwapBalances
}): UseSimpleSwapTradeReviewBaseReturn {
  const {
    mutate: { setSwapAmount },
    state: { slippageToleranceOptions },
  } = useDerivedStateSimpleSwap<EvmChainId & SupportedChainId>()

  const {
    state: { isDetailsCollapsed, wasDetailsTouched },
    mutate: { resetDetailsTrackedState },
  } = useDetailsInteractionTracker()

  const { address, chainId: activeChainId } = useConnection()
  const currentConnection = useRef({ address, chainId: activeChainId })
  currentConnection.current = { address, chainId: activeChainId }
  const submitting = useRef(false)
  const [isPreparing, setIsPreparing] = useState(false)

  const client = usePublicClient({ chainId })

  const { approved } = useApproved(APPROVE_TAG_SWAP)
  const { open: confirmDialogOpen } = useDialog(DialogType.Confirm)
  const { open: reviewDialogOpen } = useDialog(DialogType.Review)
  const [slippagePercent] = useSlippageTolerance(
    slippageToleranceOptions?.storageKey,
    slippageToleranceOptions?.defaultValue,
  )

  const enabled = Boolean(
    chainId && approved && address && (confirmDialogOpen || reviewDialogOpen),
  )

  const {
    data: trade,
    isFetching: isSwapQueryFetching,
    isSuccess: isSwapQuerySuccess,
    isError: isSwapQueryError,
    error: swapQueryError,
  } = useEvmSimpleSwapTrade(enabled)

  const { refetchChain: refetchBalances } = useRefetchBalances()

  const trace = useTrace()
  const { data: prices } = usePrices({ chainId })

  const tradeRef = useRef<UseEvmTradeReturn | null>(null)
  const [status, setStatus] = useState<'pending' | 'success' | 'error'>(
    'pending',
  )

  const isWrap = isWrapTrade(token0, token1)
  const isUnwrap = isUnwrapTrade(token0, token1)

  const onSwapSuccess = useCallback(
    async (hash: SendTransactionReturnType) => {
      const submittedTrade = tradeRef.current
      if (!submittedTrade || !chainId) return

      let refreshedConfirmedBalances = false
      try {
        setStatus('pending')
        const ts = new Date().getTime()
        const promise = waitForSuccessfulReceipt(client, hash)

        sendAnalyticsEvent(SwapEventName.SWAP_SIGNED, {
          ...(trace as Record<string, unknown>),
          txHash: hash,
          chainId: chainId,
          token0:
            tradeRef?.current?.amountIn?.currency?.type === 'token'
              ? tradeRef?.current?.amountIn?.currency?.address
              : evmNativeAddress,
          token1:
            tradeRef?.current?.amountOut?.currency?.type === 'token'
              ? tradeRef?.current?.amountOut?.currency?.address
              : evmNativeAddress,
          amountIn: tradeRef?.current?.amountIn?.amount,
          amountOut: tradeRef?.current?.amountOut?.amount,
          amountOutMin: tradeRef?.current?.minAmountOut?.amount,
        })

        void createToast({
          account: address,
          type: 'swap',
          chainId: chainId,
          txHash: hash,
          promise,
          summary: {
            pending: `${
              isWrap ? 'Wrapping' : isUnwrap ? 'Unwrapping' : 'Swapping'
            } ${submittedTrade.amountIn?.toSignificant(6)} ${
              submittedTrade.amountIn?.currency.symbol
            } ${
              isWrap ? 'to' : isUnwrap ? 'to' : 'for'
            } ${submittedTrade.amountOut?.toSignificant(6)} ${
              submittedTrade.amountOut?.currency.symbol
            }`,
            completed: `${
              isWrap ? 'Wrap' : isUnwrap ? 'Unwrap' : 'Swap'
            } ${submittedTrade.amountIn?.toSignificant(6)} ${
              submittedTrade.amountIn?.currency.symbol
            } ${
              isWrap ? 'to' : isUnwrap ? 'to' : 'for'
            } ${submittedTrade.amountOut?.toSignificant(6)} ${
              submittedTrade.amountOut?.currency.symbol
            }`,
            failed: `Something went wrong when trying to ${
              isWrap ? 'wrap' : isUnwrap ? 'unwrap' : 'swap'
            } ${submittedTrade.amountIn?.currency.symbol} ${
              isWrap ? 'to' : isUnwrap ? 'to' : 'for'
            } ${submittedTrade.amountOut?.currency.symbol}`,
          },
          timestamp: ts,
          groupTimestamp: ts,
          autoClose: variant === 'perps' ? TOAST_AUTOCLOSE_TIME : undefined,
          variant: variant,
        })

        const receipt = await promise
        setStatus('success')
        if (refreshConfirmedBalances) {
          try {
            refreshConfirmedBalances(chainId, receipt.from)
            refreshedConfirmedBalances = true
          } catch (error) {
            console.warn('Failed to refresh balances after swap', error)
          }
        }
        try {
          const trade = tradeRef.current
          sendAnalyticsEvent(SwapEventName.SWAP_TRANSACTION_COMPLETED, {
            txHash: hash,
            from: receipt.from,
            chain_id: chainId,
            tx: stringify(trade?.tx),
          })
          if (trade?.amountIn?.currency && trade?.amountOut?.currency) {
            const token0Usd =
              prices?.get(trade?.amountIn?.currency.wrap().address) ?? 0
            const swapAmountUsd = Amount.tryFromHuman(
              trade?.amountIn?.currency,
              trade?.amountIn?.toString(),
            )?.mulHuman(token0Usd)
            const swapDetails = {
              location: '_SimpleSwapTradeReviewDialog',
              action: 'onSwapSuccess',
              chainId: String(chainId),
              token0:
                trade?.amountIn?.currency.type === 'native'
                  ? 'native'
                  : trade?.amountIn?.currency.address,
              token0Symbol: trade?.amountIn?.currency.symbol ?? 'N/A',
              token1:
                trade?.amountOut?.currency.type === 'native'
                  ? 'native'
                  : trade?.amountOut?.currency.address,
              token1Symbol: trade?.amountOut?.currency.symbol ?? 'N/A',
              swapAmount: trade?.amountIn?.toString(),
              swapAmountUsd:
                swapAmountUsd && token0Usd ? swapAmountUsd?.toString() : 'N/A',
              feeUsd: trade?.fee ? trade.fee?.replaceAll('$', '') : 'N/A',
              recipient: recipient ? recipient : 'N/A',
              timestamp: Date.now().toString(),
              detailsCollapsedState: isDetailsCollapsed ? 'closed' : 'open',
              wasDetailsTouched: wasDetailsTouched ? 'yes' : 'no',
            }
            void sendDrilldownLog({
              dataForLog: swapDetails,
              extraFields: {
                detailsCollapsedState: swapDetails.detailsCollapsedState,
                feeUsd: swapDetails.feeUsd,
                chainId: swapDetails.chainId,
                wasDetailsTouched: swapDetails.wasDetailsTouched,
                recipient: swapDetails.recipient,
              },
              logLevel: 'info',
            }).catch((error) => {
              console.warn('Failed to record successful swap telemetry', error)
            })
          }
        } catch (error) {
          console.warn('Failed to record successful swap telemetry', error)
        }
      } catch (error) {
        setStatus('error')
        if (
          error instanceof TransactionReceiptRevertedError ||
          error instanceof TransactionReplacedError
        ) {
          const trade = tradeRef.current
          sendAnalyticsEvent(SwapEventName.SWAP_TRANSACTION_FAILED, {
            txHash: hash,
            chain_id: chainId,
            token_from:
              trade?.amountIn?.currency.type === 'token'
                ? trade?.amountIn?.currency.address
                : NativeAddress,
            token_to:
              trade?.amountOut?.currency.type === 'token'
                ? trade?.amountOut?.currency.address
                : NativeAddress,
            tx: stringify(trade?.tx),
          })
        }
      } finally {
        setSwapAmount('')
        if (!refreshedConfirmedBalances) {
          refetchBalances(chainId)
        }
        resetDetailsTrackedState()
      }
    },
    [
      setSwapAmount,
      chainId,
      client,
      address,
      isWrap,
      isUnwrap,
      refetchBalances,
      refreshConfirmedBalances,
      trace,
      prices,
      recipient,
      resetDetailsTrackedState,
      isDetailsCollapsed,
      wasDetailsTouched,
      variant,
    ],
  )

  const onSwapError = useCallback(
    (e: Error) => {
      if (isUserRejectedError(e)) {
        return
      }

      const submittedTrade = tradeRef.current
      const tokenFrom = submittedTrade?.amountIn?.currency
        ? getEvmCurrencyAddress(submittedTrade.amountIn.currency)
        : 'unknown'
      const tokenTo = submittedTrade?.amountOut?.currency
        ? getEvmCurrencyAddress(submittedTrade.amountOut.currency)
        : 'unknown'
      const tx = stringify(submittedTrade?.tx)

      logger.error(e, {
        location: 'SimpleSwapTradeReviewDialog',
        token_from: tokenFrom,
        token_to: tokenTo,
        tx,
      })
      sendAnalyticsEvent(SwapEventName.SWAP_ERROR, {
        token_from: tokenFrom,
        token_to: tokenTo,
        tx,
        error: e instanceof Error ? e.message : undefined,
      })
      createErrorToast(e.message, false, variant)
    },
    [variant],
  )

  const {
    mutateAsync: sendTransactionAsync,
    isPending: isWritePending,
    data: txHash,
  } = useSendTransaction()

  const executeTrade = useCallback(
    async (trade: UseEvmTradeReturn, confirm: () => void) => {
      if (
        submitting.current ||
        !trade.tx ||
        activeChainId !== chainId ||
        address?.toLowerCase() !== trade.tx.from.toLowerCase()
      )
        return

      tradeRef.current = trade
      const { to, gas, data, value } = trade.tx

      submitting.current = true
      setIsPreparing(true)
      try {
        const fees = await getRobinhoodTransactionFees(chainId, client)
        if (
          currentConnection.current.chainId !== chainId ||
          currentConnection.current.address?.toLowerCase() !==
            trade.tx.from.toLowerCase()
        ) {
          throw new Error(
            'The connected wallet changed. Review the swap again.',
          )
        }
        const hash = await sendTransactionAsync({
          chainId,
          account: address,
          to,
          data,
          value,
          gas: gas
            ? addGasMargin(BigInt(gas), EVM_TRADE_GAS_MARGIN_PERCENT)
            : undefined,
          ...fees,
        })
        confirm()
        await onSwapSuccess(hash)
      } catch (error) {
        onSwapError(
          error instanceof Error ? error : new Error('Failed to submit swap'),
        )
      } finally {
        submitting.current = false
        setIsPreparing(false)
      }
    },
    [
      activeChainId,
      address,
      chainId,
      client,
      onSwapError,
      onSwapSuccess,
      sendTransactionAsync,
    ],
  )

  const write = useMemo(() => {
    if (
      !trade?.tx ||
      activeChainId !== chainId ||
      address?.toLowerCase() !== trade.tx.from.toLowerCase()
    )
      return undefined

    return async (confirm: () => void) => executeTrade(trade, confirm)
  }, [activeChainId, address, chainId, executeTrade, trade])

  return {
    trade,
    tradeRef: tradeRef,
    write,
    isWritePending: isPreparing || isWritePending,
    txHash,
    status,
    slippagePercent,
    isSwapQueryFetching,
    isSwapQuerySuccess,
    isSwapQueryError,
    swapQueryError,
    isWrap,
    isUnwrap,
  }
}
