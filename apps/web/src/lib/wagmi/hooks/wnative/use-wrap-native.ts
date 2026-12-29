'use client'

import { createErrorToast, createToast } from '@sushiswap/notifications'
import { InterfaceEventName, sendAnalyticsEvent } from '@sushiswap/telemetry'
import { useCallback, useMemo } from 'react'
import { logger } from 'src/lib/logger'
import { isUserRejectedError } from 'src/lib/wagmi/errors'
import { waitForSuccessfulReceipt } from 'src/lib/wagmi/transactions/wait-for-successful-receipt'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import type { Amount } from 'sushi'
import { type EvmCurrency, weth9Abi_deposit } from 'sushi/evm'
import { usePublicClient, useSimulateContract, useWriteContract } from 'wagmi'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'

interface UseWrapNativeParams {
  amount: Amount<EvmCurrency> | undefined
  enabled?: boolean
  onConfirmed?: () => void
}

export const useWrapNative = ({
  amount,
  enabled = true,
  onConfirmed,
}: UseWrapNativeParams) => {
  const address = useAccount('evm')
  const client = usePublicClient({ chainId: amount?.currency.chainId })
  const { refetchChain } = useRefetchBalances()

  const onError = useCallback((e: Error) => {
    if (isUserRejectedError(e)) {
      return
    }

    logger.error(e, {
      location: 'useWrapNative',
      action: 'mutationError',
    })
    createErrorToast(e?.message, true)
  }, [])

  const {
    data: simulation,
    isError: isSimulationError,
    refetch: retrySimulation,
  } = useSimulateContract({
    chainId: amount?.currency.chainId,
    address: amount?.currency.wrap().address,
    abi: weth9Abi_deposit,
    functionName: 'deposit',
    value: amount?.amount,
    query: {
      enabled: Boolean(enabled && amount && amount.currency.type === 'native'),
    },
  })

  const {
    mutateAsync: writeContractAsync,
    mutate: _,
    ...rest
  } = useWriteContract({
    mutation: {
      onMutate: () => ({ amount, address, client, onConfirmed }),
      async onSuccess(hash, _request, submitted) {
        if (!submitted?.amount || !submitted.client) return

        const { chainId, symbol } = submitted.amount.currency
        sendAnalyticsEvent(InterfaceEventName.WRAP_TOKEN_TXN_SUBMITTED, {
          chain_id: chainId,
          token_address: submitted.amount.currency.wrap().address,
          token_symbol: symbol,
        })
        try {
          const ts = Date.now()
          const receiptPromise = waitForSuccessfulReceipt(
            submitted.client,
            hash,
          )

          void createToast({
            account: submitted.address,
            type: 'swap',
            chainId,
            txHash: hash,
            promise: receiptPromise,
            summary: {
              pending: `Wrapping ${symbol}`,
              completed: `Successfully wrapped ${symbol}`,
              failed: `Something went wrong wrapping ${symbol}`,
            },
            groupTimestamp: ts,
            timestamp: ts,
          })

          await receiptPromise
          refetchChain(chainId)
          submitted.onConfirmed?.()
        } catch (error) {
          logger.error(error, {
            location: 'useWrapNative',
            action: 'waitForReceipt',
          })
        }
      },
      onError,
    },
  })

  const write = useMemo(() => {
    if (!enabled || !simulation) return undefined

    return async () => {
      try {
        await writeContractAsync(simulation.request)
      } catch (error) {
        if (isUserRejectedError(error)) {
          return
        }
        logger.error(error, {
          location: 'useWrapNative',
          action: 'sendTransaction',
        })
      }
    }
  }, [enabled, simulation, writeContractAsync])

  return {
    ...rest,
    write,
    isSimulationError,
    retrySimulation,
  }
}
