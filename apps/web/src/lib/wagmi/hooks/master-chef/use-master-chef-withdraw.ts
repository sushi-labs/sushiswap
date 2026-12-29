'use client'

import { createErrorToast, createToast } from '@sushiswap/notifications'
import { useCallback, useMemo } from 'react'
import { logger } from 'src/lib/logger'
import { isUserRejectedError } from 'src/lib/wagmi/errors'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import type { Amount, Token } from 'sushi'
import {
  ChefType,
  type EvmChainId,
  masterChefV1Abi_withdraw,
  masterChefV2Abi_withdraw,
  miniChefV2Abi_withdrawAndHarvest,
} from 'sushi/evm'
import {
  type UseSimulateContractParameters,
  usePublicClient,
  useSimulateContract,
  useWriteContract,
} from 'wagmi'
import type { SendTransactionReturnType } from 'wagmi/actions'
import { getMasterChefContractConfig } from './use-master-chef-contract'

interface UseMasterChefWithdrawParams {
  chainId: EvmChainId
  chef: ChefType
  pid: number
  amount?: Amount<Token>
  enabled?: boolean
}

export const useMasterChefWithdraw = ({
  chainId,
  amount,
  chef,
  pid,
  enabled = true,
}: UseMasterChefWithdrawParams) => {
  const address = useAccount('evm')
  const client = usePublicClient()

  const onSuccess = useCallback(
    (data: SendTransactionReturnType) => {
      if (!amount) return

      const ts = new Date().getTime()
      void createToast({
        account: address,
        type: 'burn',
        chainId,
        txHash: data,
        promise: client.waitForTransactionReceipt({ hash: data }),
        summary: {
          pending: `Unstaking ${amount.toSignificant(6)} ${
            amount.currency.symbol
          } tokens`,
          completed: `Successfully unstaked ${amount.toSignificant(6)} ${
            amount.currency.symbol
          } tokens`,
          failed: `Something went wrong when unstaking ${amount.currency.symbol} tokens`,
        },
        groupTimestamp: ts,
        timestamp: ts,
      })
    },
    [amount, client, chainId, address],
  )

  const onError = useCallback((e: Error) => {
    if (isUserRejectedError(e)) {
      return
    }

    logger.error(e, {
      location: 'useMasterChefWithdraw',
      action: 'mutationError',
    })
    createErrorToast(e?.message, true)
  }, [])

  const prepare = useMemo(() => {
    if (!address || !chainId || !amount || !chef) return {}

    if (getMasterChefContractConfig(chainId, chef)?.address) {
      let data
      switch (chef) {
        case ChefType.MasterChefV1:
          data = {
            abi: masterChefV1Abi_withdraw,
            functionName: 'withdraw',
            args: [BigInt(pid), BigInt(amount.amount.toString())],
          }
          break
        case ChefType.MasterChefV2:
          data = {
            abi: masterChefV2Abi_withdraw,
            functionName: 'withdraw',
            args: [BigInt(pid), BigInt(amount.amount.toString()), address],
          }
          break
        case ChefType.MiniChef:
          data = {
            abi: miniChefV2Abi_withdrawAndHarvest,
            functionName: 'withdrawAndHarvest',
            args: [BigInt(pid), BigInt(amount.amount.toString()), address],
          }
      }

      return {
        account: address,
        address: getMasterChefContractConfig(chainId, chef)?.address,
        ...data,
      } satisfies UseSimulateContractParameters
    }
  }, [address, amount, chainId, chef, pid])

  const { data: simulation } = useSimulateContract({
    ...prepare,
    chainId,
    query: { enabled },
  })

  const {
    mutateAsync: writeContractAsync,
    mutate: _,
    ...rest
  } = useWriteContract({
    mutation: {
      onError,
      onSuccess,
    },
  })

  const write = useMemo(
    () => {
      if (!simulation?.request) return

      return async (confirm?: () => void) => {
        try {
          await writeContractAsync(simulation.request as any)

          confirm?.()
        } catch {}
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    // biome-ignore lint/correctness/useExhaustiveDependencies: The const assertion reduces TypeScript inference work.
    [simulation?.request, writeContractAsync] as const,
  )

  return {
    ...rest,
    write,
  }
}
