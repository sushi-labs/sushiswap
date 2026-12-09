'use client'

import {
  Button,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  List,
  Message,
  SkeletonText,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { ReviewDetailRow } from 'src/lib/components/review-detail-row'
import {
  type CowLimitPrice,
  formatPriceDifference,
  getOrderPrice,
  getPriceDifference,
} from 'src/lib/swap/cow/amounts'
import type { CowLimitChainId } from 'src/lib/swap/cow/chains'
import {
  DialogConfirm,
  DialogProvider,
  DialogReview,
} from 'src/lib/transaction-dialog'
import { Checker } from 'src/lib/wagmi/systems/checker'
import { Amount } from 'sushi'
import { getEvmChainById, isEvmAddressEqual } from 'sushi/evm'
import { DialogBody } from '../../swap/_ui/simple-swap-trade-review-dialog/dialog-body'
import { RecipientSection } from '../../swap/_ui/simple-swap-trade-review-dialog/recipient-section'
import { TradeAmounts } from '../../swap/_ui/simple-swap-trade-review-dialog/trade-amounts'
import { formatCowRelativeTime, formatCowTimestamp } from './cow-format'
import type { CowOrderAction, CowReviewedOrder } from './use-cow-order-action'
import { useCowTokens } from './use-cow-tokens'

function getStepsNote(
  review: CowReviewedOrder,
  action: CowOrderAction,
): string | undefined {
  const notes: string[] = []
  if (review.wrapNative && !action.progress.wrapped)
    notes.push(
      'Native tokens your wrapped balance does not cover are wrapped first (network gas).',
    )
  if (review.previous)
    notes.push(
      review.atomicReplacement
        ? 'Placing the replacement cancels the original order.'
        : action.progress.cancelled
          ? 'The original order was cancelled. Confirm to place the replacement.'
          : 'The original order is cancelled on-chain first (network gas).',
    )
  return notes.length ? notes.join(' ') : undefined
}

function CowOrderReviewContent({
  chainId,
  review,
  action,
  marketPrice,
  onPlaced,
}: {
  chainId: CowLimitChainId
  review: CowReviewedOrder
  action: CowOrderAction
  marketPrice: CowLimitPrice | undefined
  onPlaced(): void
}): React.JSX.Element {
  const { order } = review.prepared
  const { sell, buy } = useCowTokens(chainId, order.sellToken, order.buyToken)
  const steps = getStepsNote(review, action)
  const chain = getEvmChainById(chainId)
  const awaitingAuthorization = action.progress.posted
  const confirm = awaitingAuthorization
    ? action.authorizeOnchain
    : action.submit
  const submitLabel = review.previous ? 'Replace order' : 'Place order'

  const limitPrice = sell && buy ? getOrderPrice(order, sell, buy) : undefined
  // The form's market price, if it is still for this order's pair.
  const market =
    marketPrice &&
    sell &&
    buy &&
    isEvmAddressEqual(marketPrice.base.wrap().address, sell.address) &&
    isEvmAddressEqual(marketPrice.quote.wrap().address, buy.wrap().address)
      ? marketPrice
      : undefined
  const difference =
    limitPrice && market ? getPriceDifference(limitPrice, market) : undefined
  const previousPrice =
    review.previous && sell && buy
      ? getOrderPrice(review.previous, sell, buy)
      : undefined

  return (
    <DialogContent className="max-h-[80vh]">
      <DialogHeader>
        <DialogTitle className="!text-2xl">
          {review.previous ? 'Review order changes' : 'Review limit order'}
        </DialogTitle>
        <DialogDescription className="sr-only">
          Review the amounts, limit price, expiration, and recipient.
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <div className="flex flex-col gap-2">
          <TradeAmounts
            amountIn={sell ? new Amount(sell, order.sellAmount) : undefined}
            amountOut={buy ? new Amount(buy, order.buyAmount) : undefined}
            amountOutLabel="Minimum received"
            isLoading={!sell || !buy}
          />
          <List className="!pt-0 !gap-0">
            <List.Control className="border-transparent !bg-transparent !px-0">
              <ReviewDetailRow title="Network">
                <div className="flex items-center gap-1">
                  <NetworkIcon chainId={chainId} className="size-4" />
                  {chain.name}
                </div>
              </ReviewDetailRow>
              <ReviewDetailRow title="Limit price">
                {limitPrice && sell && buy ? (
                  `1 ${sell.symbol} = ${limitPrice.toSignificant(6)} ${buy.symbol}`
                ) : (
                  <SkeletonText align="right" fontSize="sm" />
                )}
              </ReviewDetailRow>
              {previousPrice && sell && buy && (
                <ReviewDetailRow title="Previous price">
                  {`1 ${sell.symbol} = ${previousPrice.toSignificant(6)} ${buy.symbol}`}
                </ReviewDetailRow>
              )}
              {difference && (
                <ReviewDetailRow title="Vs. market">
                  <span
                    className={difference.lt(0) ? 'text-red' : 'text-green'}
                  >
                    {formatPriceDifference(difference)}
                  </span>
                </ReviewDetailRow>
              )}
              <ReviewDetailRow title="Partial fills">Allowed</ReviewDetailRow>
              <ReviewDetailRow title="Expires">
                <span title={formatCowTimestamp(order.validTo)}>
                  {formatCowRelativeTime(order.validTo)}
                </span>
              </ReviewDetailRow>
            </List.Control>
          </List>
        </div>
        <RecipientSection chainId={chainId} recipient={order.receiver} />
        {steps && (
          <Message variant="muted" size="sm">
            {steps}
          </Message>
        )}
        {action.error && (
          <Message variant="destructive" size="sm" role="alert">
            {action.error}
          </Message>
        )}
      </DialogBody>
      <DialogFooter>
        <Checker.Connect namespace="evm">
          <Checker.Network chainId={chainId}>
            <div className="flex w-full flex-col gap-2">
              <Button
                fullWidth
                size="xl"
                loading={action.busy}
                disabled={action.busy}
                onClick={() => confirm(onPlaced)}
              >
                {awaitingAuthorization
                  ? 'Authorize on-chain (network gas)'
                  : submitLabel}
              </Button>
              {action.canPresign && !awaitingAuthorization && (
                <Button
                  fullWidth
                  variant="secondary"
                  disabled={action.busy}
                  onClick={() => action.authorizeOnchain(onPlaced)}
                >
                  Authorize on-chain (network gas)
                </Button>
              )}
            </div>
          </Checker.Network>
        </Checker.Connect>
      </DialogFooter>
    </DialogContent>
  )
}

// Wraps the review trigger, which opens the dialog once the order is prepared.
export function CowOrderReviewDialog({
  chainId,
  action,
  marketPrice,
  onPlaced,
  children,
}: {
  chainId: CowLimitChainId
  action: CowOrderAction
  marketPrice: CowLimitPrice | undefined
  onPlaced(): void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <DialogProvider>
      <DialogReview>
        {({ confirm }) => (
          <>
            {children}
            {action.review && (
              <CowOrderReviewContent
                chainId={chainId}
                review={action.review}
                action={action}
                marketPrice={marketPrice}
                onPlaced={() => {
                  confirm()
                  onPlaced()
                }}
              />
            )}
          </>
        )}
      </DialogReview>
      <DialogConfirm
        chainId={chainId}
        status="success"
        testId="place-another-order"
        buttonText="Place another order"
        txHash={undefined}
        successTitle="Limit order placed"
        successMessage="Track your limit order and its fills in View orders."
      />
    </DialogProvider>
  )
}
