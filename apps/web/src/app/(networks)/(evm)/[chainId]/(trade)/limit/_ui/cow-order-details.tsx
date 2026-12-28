'use client'

import { OrderStatus } from '@cowprotocol/cow-sdk'
import {
  Button,
  DialogFooter,
  LinkExternal,
  List,
  SkeletonText,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { getOrderPrice, getRemainingSellAmount } from 'src/lib/swap/cow/amounts'
import { type CowLimitChainId, getCowOrderLink } from 'src/lib/swap/cow/chains'
import { isCowOrderOpen } from 'src/lib/swap/cow/order'
import { getEvmChainById } from 'sushi/evm'
import { DialogBody } from '../../swap/_ui/simple-swap-trade-review-dialog/dialog-body'
import { CowCancelOrder } from './cow-cancel-order'
import { formatCowTimestamp, formatCowTokenAmount } from './cow-format'
import { CowOrderStatus } from './cow-limit-columns'
import { CowOrderFills } from './cow-order-fills'
import type { CowOrderRow } from './use-cow-orders'
import { useCowTokens } from './use-cow-tokens'

export function CowOrderDetails({
  formChainId,
  order,
  reviewCancellation,
  onEdit,
  disabled,
}: {
  formChainId: CowLimitChainId
  order: CowOrderRow
  reviewCancellation?: boolean
  onEdit(order: CowOrderRow): void
  disabled: boolean
}): React.JSX.Element {
  const { chainId } = order
  const network = getEvmChainById(chainId).name
  const { sell, buy } = useCowTokens(chainId, order.sellToken, order.buyToken)
  const open = isCowOrderOpen(order)

  return (
    <>
      <DialogBody>
        <List className="!pt-0">
          <List.Control>
            <List.KeyValue title="Network">
              <span className="flex items-center gap-1.5">
                <NetworkIcon chainId={chainId} width={16} height={16} />
                {network}
              </span>
            </List.KeyValue>
            <List.KeyValue title="Status">
              <CowOrderStatus order={order} />
            </List.KeyValue>
            <List.KeyValue title="Sell">
              {sell ? (
                formatCowTokenAmount(sell, order.sellAmount)
              ) : (
                <SkeletonText fontSize="sm" align="right" />
              )}
            </List.KeyValue>
            <List.KeyValue title="Min. received">
              {buy ? (
                formatCowTokenAmount(buy, order.buyAmount)
              ) : (
                <SkeletonText fontSize="sm" align="right" />
              )}
            </List.KeyValue>
            {open && sell && (
              <List.KeyValue title="Remaining">
                {formatCowTokenAmount(sell, getRemainingSellAmount(order))}
              </List.KeyValue>
            )}
            {sell && buy && (
              <>
                <List.KeyValue title="Limit price">
                  1 {sell.symbol} ={' '}
                  {getOrderPrice(order, sell, buy).toSignificant(6)}{' '}
                  {buy.symbol}
                </List.KeyValue>
                <List.KeyValue title="Sold / received">
                  {formatCowTokenAmount(sell, order.executedSellAmount)} /{' '}
                  {formatCowTokenAmount(buy, order.executedBuyAmount)}
                </List.KeyValue>
              </>
            )}
            <List.KeyValue title="Created">
              {formatCowTimestamp(order.creationDate)}
            </List.KeyValue>
            <List.KeyValue title="Expires">
              {formatCowTimestamp(order.validTo)}
            </List.KeyValue>
            <List.KeyValue title="Explorer">
              <LinkExternal
                className="text-pink hover:underline"
                href={getCowOrderLink(chainId, order.uid)}
              >
                CoW Explorer
              </LinkExternal>
            </List.KeyValue>
          </List.Control>
          <List.Control>
            <CowOrderFills chainId={chainId} order={order} />
          </List.Control>
        </List>
      </DialogBody>
      {open && (
        <DialogFooter className="!flex-col gap-2 !space-x-0">
          {order.status === OrderStatus.OPEN && (
            <Button
              fullWidth
              size="xl"
              disabled={disabled || !sell || !buy}
              onClick={() => onEdit(order)}
            >
              {chainId === formChainId ? 'Edit order' : `Edit on ${network}`}
            </Button>
          )}
          <CowCancelOrder
            chainId={chainId}
            order={order}
            disabled={disabled}
            defaultReview={reviewCancellation}
          />
        </DialogFooter>
      )}
    </>
  )
}
