'use client'

import { Message } from '@sushiswap/ui'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useEffect, useEffectEvent } from 'react'
import { getNetworkKey } from 'src/lib/network'
import type { CowLimitChainId } from 'src/lib/swap/cow/chains'
import { StockTokenRegion } from 'src/lib/wagmi/systems/checker/stock-token-region'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { type EvmAddress, isEvmAddressEqual } from 'sushi/evm'
import { useDerivedStateSimpleSwap } from '../../swap/_ui/derivedstate-simple-swap-provider'
import { SimpleSwapTokenNotFoundDialog } from '../../swap/_ui/simple-swap-token-not-found-dialog'
import { SimpleSwapWidgetFrame } from '../../swap/_ui/simple-swap-widget-frame'
import { CowLimitInputs } from './cow-limit-inputs'
import { CowLimitReviewButton } from './cow-limit-review-button'
import { CowOrderReviewDialog } from './cow-order-review'
import { CowOrders } from './cow-orders'
import { useCowLimitDraft } from './use-cow-limit-draft'
import { useCowLimitPrice } from './use-cow-limit-price'
import { useCowOrderAction } from './use-cow-order-action'
import type { CowOrderRow } from './use-cow-orders'

const pendingEditKey = ['cow-pending-edit'] as const

export function CowLimitWidget(): React.JSX.Element {
  const owner = useAccount('evm')
  const {
    state: { chainId },
  } = useDerivedStateSimpleSwap<CowLimitChainId>()
  return (
    <CowLimitForm key={`${chainId}:${owner}`} chainId={chainId} owner={owner} />
  )
}

function CowLimitForm({
  chainId,
  owner,
}: {
  chainId: CowLimitChainId
  owner?: EvmAddress
}): React.JSX.Element {
  const {
    state: { token0, token1 },
  } = useDerivedStateSimpleSwap<CowLimitChainId>()

  const action = useCowOrderAction(chainId, owner)
  const pricing = useCowLimitPrice(chainId, owner, action.busy)
  const draft = useCowLimitDraft({ chainId, owner, action, pricing })
  const router = useRouter()
  const queryClient = useQueryClient()

  // Changing the route remounts the form. Only the destination can edit this order.
  const resumeEdit = useEffectEvent(draft.edit)
  useEffect(() => {
    const order = queryClient.getQueryData<CowOrderRow>(pendingEditKey)
    if (!owner || order?.chainId !== chainId) return
    queryClient.removeQueries({ queryKey: pendingEditKey, exact: true })
    if (isEvmAddressEqual(owner, order.owner)) void resumeEdit(order)
  }, [chainId, owner, queryClient])

  function editOrder(order: CowOrderRow): void {
    if (order.chainId === chainId) {
      void draft.edit(order)
      return
    }
    queryClient.setQueryData(pendingEditKey, order)
    router.push(`/${getNetworkKey(order.chainId)}/limit`, { scroll: false })
  }

  const { sellAmount, buyAmount, inputError, hasCurrentQuote } = pricing
  const isOrderActionPending = draft.reviewing || action.busy
  const canReview =
    !isOrderActionPending &&
    Boolean(sellAmount && buyAmount) &&
    !inputError &&
    hasCurrentQuote

  return (
    <SimpleSwapWidgetFrame chainId={chainId} mode="limit">
      <CowLimitInputs chainId={chainId} pricing={pricing} draft={draft} />
      {inputError && (
        <Message variant="destructive" size="sm" role="alert">
          {inputError}
        </Message>
      )}
      {draft.error && (
        <Message variant="destructive" size="sm" role="alert">
          {draft.error}
        </Message>
      )}
      <StockTokenRegion token0={token0} token1={token1}>
        <CowOrderReviewDialog
          chainId={chainId}
          action={action}
          marketPrice={pricing.marketPrice}
          onPlaced={draft.discard}
        >
          <CowLimitReviewButton
            chainId={chainId}
            owner={owner}
            sell={token0}
            sellAmount={sellAmount}
            replacedUid={draft.editing?.uid}
            loading={draft.reviewing}
            disabled={!canReview}
            onReview={draft.review}
          />
        </CowOrderReviewDialog>
      </StockTokenRegion>
      <CowOrders
        chainId={chainId}
        owner={owner}
        onEdit={editOrder}
        disabled={isOrderActionPending}
      />
      <SimpleSwapTokenNotFoundDialog />
    </SimpleSwapWidgetFrame>
  )
}
