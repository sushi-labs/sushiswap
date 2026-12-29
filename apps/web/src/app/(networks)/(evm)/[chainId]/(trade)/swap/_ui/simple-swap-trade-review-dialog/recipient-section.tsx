'use client'

import { Button, classNames, List } from '@sushiswap/ui'
import type { FC } from 'react'
import { getDisplayAddress } from 'src/lib/wallet/get-display-address'
import { type ChainId, getChainById, shortenAddress } from 'sushi'
import type { EvmAddress } from 'sushi/evm'
import type { SimpleSwapTradeReviewDialogVariant } from '../simple-swap-trade-review-dialog'

export const RecipientSection: FC<{
  chainId: ChainId
  recipient?: string | null
  variant: SimpleSwapTradeReviewDialogVariant
}> = ({ chainId, recipient, variant }) => {
  if (!recipient) return null

  return (
    <List className="!pt-0">
      <List.Control
        className={classNames(
          variant === 'perps' && '!border-white/[0.06] !bg-white/[0.025]',
        )}
      >
        <List.KeyValue title="Recipient">
          <Button variant="link" size="sm" asChild>
            <a
              target="_blank"
              href={
                getChainById(chainId).getAccountUrl(recipient as EvmAddress) ??
                '#'
              }
              rel="noreferrer"
            >
              {shortenAddress(getDisplayAddress(recipient))}
            </a>
          </Button>
        </List.KeyValue>
      </List.Control>
    </List>
  )
}
