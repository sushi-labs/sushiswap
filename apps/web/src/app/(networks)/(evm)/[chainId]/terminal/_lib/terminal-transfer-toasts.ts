import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import {
  createErrorToast,
  createFailedToast,
  createInfoToast,
  createSuccessToast,
} from '@sushiswap/notifications'
import { logger } from 'src/lib/logger'
import type { EvmAddress, EvmTxHash } from 'sushi/evm'

type TerminalTransferToasts = {
  submitting(): void
  confirmed(hash: EvmTxHash): void
  failed(summary: string, hash?: EvmTxHash): void
}

export function createTerminalTransferToasts({
  account,
  chainId,
  transfer,
}: {
  account: EvmAddress
  chainId: TerminalChainId
  transfer: 'deposit' | 'withdrawal'
}): TerminalTransferToasts {
  const timestamp = Date.now()
  const notification = {
    account,
    type: 'send' as const,
    chainId,
    timestamp,
    groupTimestamp: timestamp,
  }

  return {
    submitting() {
      void createInfoToast({
        ...notification,
        summary: `Submitting ${transfer}…`,
        autoClose: 2_000,
      }).catch(logger.error)
    },
    confirmed(hash) {
      void createSuccessToast({
        ...notification,
        txHash: hash,
        summary:
          transfer === 'deposit'
            ? 'Deposit confirmed.'
            : 'Withdrawal confirmed.',
      }).catch(logger.error)
    },
    failed(summary, hash) {
      if (hash) {
        void createFailedToast({
          ...notification,
          txHash: hash,
          summary,
        }).catch(logger.error)
      } else {
        createErrorToast(summary, false)
      }
    },
  }
}
