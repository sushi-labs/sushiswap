'use client'

import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { getEvmTokenTransferRequest } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/get-evm-token-transfer-request'
import { sendTerminalTransaction } from 'src/lib/wagmi/transactions/terminal-transaction-client'
import {
  TransactionReceiptRevertedError,
  TransactionReplacedError,
  waitForSuccessfulReceipt,
} from 'src/lib/wagmi/transactions/wait-for-successful-receipt'
import type { Amount } from 'sushi'
import {
  type EvmAddress,
  type EvmCurrency,
  type EvmTxHash,
  isEvmAddressEqual,
} from 'sushi/evm'
import { BaseError, isAddress, zeroAddress } from 'viem'
import { usePublicClient } from 'wagmi'
import { isConfirmedTerminalTransfer } from './is-confirmed-terminal-transfer'
import { refreshTerminalBalances } from './terminal-balance-refresh'
import { createTerminalTransferToasts } from './terminal-transfer-toasts'

type Withdrawal = {
  amount: Amount<EvmCurrency>
  recipient: EvmAddress
}

type TerminalWithdraw = {
  withdraw(request: Withdrawal): Promise<boolean>
  reset(): void
  error: string | undefined
  isPending: boolean
}

export function isTerminalWithdrawalRecipient(
  recipient: string,
  source: EvmAddress,
): recipient is EvmAddress {
  return (
    isAddress(recipient) &&
    !isEvmAddressEqual(recipient, zeroAddress) &&
    !isEvmAddressEqual(recipient, source)
  )
}

function getWithdrawalErrorMessage(error: unknown): string {
  if (error instanceof BaseError) return error.shortMessage
  if (error instanceof Error) return error.message
  return 'The withdrawal did not complete.'
}

export function useTerminalWithdraw({
  chainId,
  address,
}: {
  chainId: TerminalChainId
  address: EvmAddress
}): TerminalWithdraw {
  const client = usePublicClient({ chainId })
  const queryClient = useQueryClient()
  const inFlight = useRef(false)
  const mutation = useMutation({
    retry: false,
    mutationFn: async ({ amount, recipient }: Withdrawal) => {
      const toasts = createTerminalTransferToasts({
        account: address,
        chainId,
        transfer: 'withdrawal',
      })
      let hash: EvmTxHash | undefined

      try {
        if (!isTerminalWithdrawalRecipient(recipient, address)) {
          throw new Error(
            'Enter a valid recipient other than your terminal wallet.',
          )
        }
        if (amount.currency.chainId !== chainId || amount.amount <= 0n) {
          throw new Error('Review the asset and amount for this withdrawal.')
        }
        if (client?.chain?.id !== chainId) {
          throw new Error('The withdrawal network is unavailable.')
        }

        toasts.submitting()

        hash = await sendTerminalTransaction({
          chainId,
          address,
          transaction: getEvmTokenTransferRequest({
            amount,
            destination: recipient,
          }),
        })

        const receipt = await waitForSuccessfulReceipt(client, hash, {
          onReplacementHash(replacementHash) {
            hash = replacementHash
          },
        }).catch((error: unknown) => {
          if (
            error instanceof TransactionReceiptRevertedError ||
            error instanceof TransactionReplacedError
          ) {
            throw new Error('The withdrawal did not complete.')
          }
          throw new Error(
            'Could not verify the withdrawal. Check the transaction before sending again.',
          )
        })
        hash = receipt.transactionHash

        if (
          !amount.currency.isNative &&
          !isConfirmedTerminalTransfer({
            logs: receipt.logs,
            token: amount.currency.wrap().address,
            source: address,
            recipient,
          })
        ) {
          throw new Error(
            'The transaction did not confirm a transfer to the recipient.',
          )
        }
      } catch (error) {
        toasts.failed(getWithdrawalErrorMessage(error), hash)
        throw error
      }

      toasts.confirmed(hash)
    },
    onSuccess(_, { recipient }) {
      refreshTerminalBalances(queryClient, chainId, [address, recipient])
    },
  })

  async function withdraw(request: Withdrawal): Promise<boolean> {
    if (inFlight.current) return false
    inFlight.current = true
    try {
      await mutation.mutateAsync(request)
      return true
    } catch {
      return false
    } finally {
      inFlight.current = false
    }
  }

  function reset(): void {
    if (inFlight.current) return
    mutation.reset()
  }

  return {
    withdraw,
    reset,
    error: mutation.error
      ? getWithdrawalErrorMessage(mutation.error)
      : undefined,
    isPending: mutation.isPending,
  }
}
