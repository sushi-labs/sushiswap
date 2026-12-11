'use client'

import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getConnection } from '@wagmi/core'
import { useRef } from 'react'
import { getEvmTokenTransferRequest } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/get-evm-token-transfer-request'
import {
  TransactionReceiptRevertedError,
  TransactionReplacedError,
  waitForSuccessfulReceipt,
} from 'src/lib/wagmi/transactions/wait-for-successful-receipt'
import { isPrivyEvmConnector } from 'src/lib/wallet/privy/privy-evm-connector'
import type { Amount } from 'sushi'
import {
  type EvmAddress,
  type EvmCurrency,
  type EvmTxHash,
  isEvmAddressEqual,
} from 'sushi/evm'
import { BaseError, UserRejectedRequestError } from 'viem'
import {
  type Connector,
  useConfig,
  usePublicClient,
  useSendTransaction,
} from 'wagmi'
import { isConfirmedTerminalTransfer } from './is-confirmed-terminal-transfer'
import { refreshTerminalBalances } from './terminal-balance-refresh'
import { createTerminalTransferToasts } from './terminal-transfer-toasts'

type Deposit = {
  address: EvmAddress
  amount: Amount<EvmCurrency>
  chainId: TerminalChainId
  connector: Connector
  source: EvmAddress
}

type TerminalDeposit = {
  deposit(request: Deposit): Promise<boolean>
  reset(): void
  error: string | undefined
  isPending: boolean
}

export function useTerminalDeposit({
  chainId,
  onFunded,
}: {
  chainId: TerminalChainId
  onFunded: (address: EvmAddress, chainId: TerminalChainId) => void
}): TerminalDeposit {
  const config = useConfig()
  const client = usePublicClient({ chainId })
  const queryClient = useQueryClient()
  const { mutateAsync: sendTransaction } = useSendTransaction()
  const inFlight = useRef(false)
  const mutation = useMutation({
    mutationFn: async ({
      address,
      amount,
      chainId,
      connector,
      source,
    }: Deposit) => {
      const toasts = createTerminalTransferToasts({
        account: source,
        chainId,
        transfer: 'deposit',
      })
      let hash: EvmTxHash | undefined
      try {
        const connection = getConnection(config)
        if (
          connection.status !== 'connected' ||
          connection.connector.uid !== connector.uid ||
          isPrivyEvmConnector(connector) ||
          !isEvmAddressEqual(connection.address, source) ||
          isEvmAddressEqual(source, address)
        ) {
          throw new Error('The funding wallet changed. Review your deposit.')
        }
        if (!client || connection.chainId !== chainId) {
          throw new Error('Switch your funding wallet to the deposit network.')
        }
        if (amount.currency.chainId !== chainId || amount.amount <= 0n) {
          throw new Error('Review the asset and amount for this deposit.')
        }

        toasts.submitting()

        try {
          hash = await sendTransaction({
            ...getEvmTokenTransferRequest({ amount, destination: address }),
            account: source,
            connector,
          })
        } catch (error) {
          if (
            error instanceof BaseError &&
            error.walk((cause) => cause instanceof UserRejectedRequestError)
          ) {
            throw new Error('Deposit was declined in your wallet.')
          }
          throw new Error(
            'Could not send the deposit. Check your wallet and balances.',
          )
        }

        const receipt = await waitForSuccessfulReceipt(client, hash, {
          onReplacementHash(replacementHash) {
            hash = replacementHash
          },
        }).catch((error: unknown) => {
          if (
            error instanceof TransactionReceiptRevertedError ||
            error instanceof TransactionReplacedError
          ) {
            throw new Error('The deposit did not complete.')
          }
          throw new Error(
            'Could not verify the deposit. Check the transaction before sending again.',
          )
        })
        hash = receipt.transactionHash

        if (
          !amount.currency.isNative &&
          !isConfirmedTerminalTransfer({
            logs: receipt.logs,
            token: amount.currency.wrap().address,
            source,
            recipient: address,
          })
        ) {
          throw new Error(
            'The transaction did not confirm a transfer to your terminal wallet.',
          )
        }
      } catch (error) {
        toasts.failed(
          error instanceof Error
            ? error.message
            : 'The deposit did not complete.',
          hash,
        )
        throw error
      }

      toasts.confirmed(hash)
    },
    onSuccess(_, { address, chainId, source }) {
      refreshTerminalBalances(queryClient, chainId, [address, source])
      onFunded(address, chainId)
    },
  })

  async function deposit(request: Deposit): Promise<boolean> {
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
    deposit,
    reset,
    error: mutation.error?.message,
    isPending: mutation.isPending,
  }
}
