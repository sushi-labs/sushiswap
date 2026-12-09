'use client'

import { OrderStatus } from '@cowprotocol/cow-sdk'
import {
  Button,
  DialogFooter,
  LinkExternal,
  List,
  SkeletonText,
} from '@sushiswap/ui'
import { getOrderPrice, getRemainingSellAmount } from 'src/lib/swap/cow/amounts'
import { type CowLimitChainId, getCowOrderLink } from 'src/lib/swap/cow/chains'
import { isCowOrderOpen } from 'src/lib/swap/cow/order'
import type { CowOrder } from 'src/lib/swap/cow/schema'
import { DialogBody } from '../../swap/_ui/simple-swap-trade-review-dialog/dialog-body'
import { CowCancelOrder } from './cow-cancel-order'
import { formatCowTimestamp, formatCowTokenAmount } from './cow-format'
import { CowOrderStatus } from './cow-limit-columns'
import { CowOrderFills } from './cow-order-fills'
import { useCowTokens } from './use-cow-tokens'

export function CowOrderDetails({
  chainId,
  order,
  onEdit,
  disabled,
}: {
  chainId: CowLimitChainId
  order: CowOrder
  onEdit(order: CowOrder): void
  disabled: boolean
}): React.JSX.Element {
  const { sell, buy } = useCowTokens(chainId, order.sellToken, order.buyToken)
  const open = isCowOrderOpen(order)

  return (
    <>
      <DialogBody>
        <List className="!pt-0">
          <List.Control>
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
                className="text-blue hover:underline"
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
              Edit order
            </Button>
          )}
          <CowCancelOrder chainId={chainId} order={order} disabled={disabled} />
        </DialogFooter>
      )}
    </>
  )
}
