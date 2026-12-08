'use client'

import { ArrowsUpDownIcon } from '@heroicons/react/24/outline'
import type {
  GetPortfolioWallet,
  PortfolioWalletToken,
} from '@sushiswap/graph-client/data-api'
import { buttonVariants } from '@sushiswap/ui'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { type ChainId, getChainById } from 'sushi'
import type { PortfolioHoldingCurrency } from '../portfolio-holdings'
import { PortfolioReceiveDialog } from './portfolio-receive-dialog'
import { PortfolioSendAction } from './portfolio-send-action'

export function PortfolioActions({
  wallets,
  chainId,
  tokens,
  isLoading,
  isError,
  isRestoring,
  onSend,
}: {
  wallets: GetPortfolioWallet
  chainId: ChainId
  tokens: readonly PortfolioWalletToken[]
  isLoading: boolean
  isError: boolean
  isRestoring: boolean
  onSend(currency: PortfolioHoldingCurrency): void
}): ReactElement {
  const hasWallet = Boolean(
    wallets.evmAddress || wallets.svmAddress || wallets.stellarAddress,
  )

  return (
    <div className="flex items-center gap-2 lg:gap-3">
      <PortfolioSendAction
        hasWallet={hasWallet}
        tokens={tokens}
        isLoading={isLoading}
        isError={isError}
        isRestoring={isRestoring}
        onSend={onSend}
      />
      <PortfolioReceiveDialog wallets={wallets} />
      <Link
        href={`/${getChainById(chainId).key}/swap`}
        className={buttonVariants({
          variant: 'ghost',
          className:
            'flex-1 lg:flex-none lg:min-w-36 lg:!border-transparent lg:!bg-pink lg:!text-white lg:hover:!bg-pink-600',
        })}
      >
        <ArrowsUpDownIcon
          className="size-5 block text-pink lg:text-primary"
          aria-hidden="true"
        />
        Swap
      </Link>
    </div>
  )
}
