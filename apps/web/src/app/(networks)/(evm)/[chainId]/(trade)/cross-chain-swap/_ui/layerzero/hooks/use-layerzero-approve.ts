'use client'

import { type UseMutationResult, useMutation } from '@tanstack/react-query'
import { getPublicClient } from '@wagmi/core'
import { useRef } from 'react'
import {
  fetchValueTransferMetadata,
  fetchValueTransferUserSteps,
} from 'src/lib/swap/value-transfer/api'
import {
  assertValueTransferQuoteIsCurrent,
  isValueTransferApproval,
  validateValueTransferUserSteps,
} from 'src/lib/swap/value-transfer/execution'
import type { ValueTransferEvmTransactionStep } from 'src/lib/swap/value-transfer/schemas'
import type { ValueTransferTrade } from 'src/lib/swap/value-transfer/trade'
import { getRobinhoodTransactionFees } from 'src/lib/wagmi/transactions/get-robinhood-transaction-fees'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { getNamespaceForChainId } from 'src/lib/wallet/namespaces/namespace-for-chain-id'
import { isEvmChainId } from 'sushi/evm'
import type { PublicClient } from 'viem'
import { useConfig, useSendTransaction } from 'wagmi'

export function useLayerZeroApprove(): UseMutationResult<
  boolean,
  Error,
  { quote: ValueTransferTrade; isCurrentQuote(): boolean }
> {
  const wallets = {
    evm: useAccount('evm'),
    svm: useAccount('svm'),
    stellar: useAccount('stellar'),
  }
  const currentWallets = useRef(wallets)
  currentWallets.current = wallets
  const approvalInProgress = useRef(false)
  const config = useConfig()
  const { sendTransactionAsync } = useSendTransaction()

  function assertWallets(quote: ValueTransferTrade): void {
    if (
      currentWallets.current[getNamespaceForChainId(quote.fromChainId)] !==
        quote.sourceAddress ||
      currentWallets.current[getNamespaceForChainId(quote.toChainId)] !==
        quote.recipient
    )
      throw new Error('The connected wallets changed. Review a new quote.')
  }

  return useMutation({
    mutationKey: ['value-transfer-approve'],
    mutationFn: async ({ quote, isCurrentQuote }) => {
      function assertCurrentQuote(): void {
        if (!isCurrentQuote())
          throw new Error('Swap inputs changed. Review a new quote.')
        assertWallets(quote)
        assertValueTransferQuoteIsCurrent(quote)
      }

      const chainId = quote.fromChainId
      if (quote.srcChain.chainType !== 'EVM' || !isEvmChainId(chainId))
        throw new Error('Connect the source EVM wallet')
      if (approvalInProgress.current)
        throw new Error('Token approval is already in progress')
      assertCurrentQuote()
      approvalInProgress.current = true
      try {
        const steps = await fetchValueTransferUserSteps({
          quoteId: quote.quote.id,
        })
        const approvals = steps.filter(
          (step): step is ValueTransferEvmTransactionStep =>
            isValueTransferApproval(step),
        )
        const metadata = approvals.length
          ? await fetchValueTransferMetadata()
          : {}
        validateValueTransferUserSteps(quote, steps, metadata)
        assertCurrentQuote()
        if (approvals.length === 0) return false
        if (
          approvals.length !==
          steps.findIndex((step) => !isValueTransferApproval(step))
        )
          throw new Error('The token approvals must come before the transfer')

        const publicClient = getPublicClient(config, { chainId })
        if (!publicClient) throw new Error('Connect the source EVM wallet')

        for (const step of approvals) {
          assertCurrentQuote()
          const encoded = step.transaction.encoded
          const request = {
            account: step.signerAddress,
            to: encoded.to,
            data: encoded.data,
            value: BigInt(encoded.value ?? '0'),
          }
          const estimateGas: PublicClient['estimateGas'] =
            publicClient.estimateGas
          const gas = await estimateGas(request)
          const fees = await getRobinhoodTransactionFees(chainId, publicClient)
          assertCurrentQuote()
          const hash = await sendTransactionAsync({
            ...request,
            gas,
            chainId,
            ...fees,
          } as Parameters<typeof sendTransactionAsync>[0])
          let replaced = false
          const receipt = await publicClient.waitForTransactionReceipt({
            hash,
            onReplaced: ({ reason }) => {
              replaced = reason !== 'repriced'
            },
          })
          if (replaced)
            throw new Error('The token approval changed. Review a new quote.')
          if (receipt.status !== 'success')
            throw new Error('The token approval reverted')
          assertCurrentQuote()
        }
        return true
      } finally {
        approvalInProgress.current = false
      }
    },
  })
}
