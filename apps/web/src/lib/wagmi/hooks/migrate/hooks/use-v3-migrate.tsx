import { createErrorToast, createToast } from '@sushiswap/notifications'
import {
  LiquidityEventName,
  LiquiditySource,
  sendAnalyticsEvent,
  useTrace,
} from '@sushiswap/telemetry'
import type { SendTransactionReturnType } from '@wagmi/core'
import { useCallback, useMemo } from 'react'
import { logger } from 'src/lib/logger'
import { isUserRejectedError } from 'src/lib/wagmi/errors'
import type { Amount } from 'sushi'
import type {
  EvmAddress,
  EvmCurrency,
  EvmToken,
  SushiSwapV3FeeAmount,
} from 'sushi/evm'
import { encodeFunctionData } from 'viem'
import {
  type UseSimulateContractParameters,
  usePublicClient,
  useSimulateContract,
  useWriteContract,
} from 'wagmi'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'
import { V3Migrator } from '../abis/V3Migrator'
import { V3MigrateAddress } from '../constants'
import type { V3MigrateChainId } from '../types'

interface UseV3Migrate {
  chainId: V3MigrateChainId
  account: EvmAddress | undefined
  enabled?: boolean
  args: {
    pair: EvmAddress<'n'>
    liquidityToMigrate: Amount<EvmCurrency> | null | undefined
    percentageToMigrate: number
    token0: EvmToken | undefined
    token1: EvmToken | undefined
    fee: SushiSwapV3FeeAmount
    tickLower: number | undefined
    tickUpper: number | undefined
    amount0Min: bigint | undefined
    amount1Min: bigint | undefined
    recipient: EvmAddress | undefined
    deadline: bigint | undefined
    refundAsETH: boolean
    noLiquidity: boolean | undefined
    sqrtPrice: bigint | undefined
  }
}

export const V3MigrateContractConfig = (chainId: V3MigrateChainId) => ({
  address: V3MigrateAddress[chainId] as EvmAddress,
  abi: V3Migrator,
})

export const useV3Migrate = ({
  account,
  args,
  chainId,
  enabled = true,
}: UseV3Migrate) => {
  const client = usePublicClient()

  const trace = useTrace()

  const { multicall: multicallContract, migrate: migrateContract } =
    useMemo(() => {
      if (
        typeof args.tickLower !== 'number' ||
        typeof args.tickUpper !== 'number' ||
        !args.liquidityToMigrate ||
        !args.amount0Min ||
        !args.amount1Min ||
        !args.recipient ||
        !args.token0 ||
        !args.token1 ||
        !args.deadline ||
        !args.sqrtPrice
      ) {
        return { multicall: null, migrate: null }
      }

      if (args.noLiquidity) {
        return {
          migrate: null,
          multicall: {
            ...V3MigrateContractConfig(chainId),
            chainId,
            functionName: 'multicall',
            args: [
              [
                encodeFunctionData({
                  abi: V3Migrator,
                  functionName: 'createAndInitializePoolIfNecessary',
                  args: [
                    args.token0.address,
                    args.token1.address,
                    args.fee,
                    args.sqrtPrice,
                  ],
                }),
                encodeFunctionData({
                  abi: V3Migrator,
                  functionName: 'migrate',
                  args: [
                    {
                      pair: args.pair,
                      liquidityToMigrate: args.liquidityToMigrate.amount,
                      percentageToMigrate: args.percentageToMigrate,
                      token0: args.token0.address,
                      token1: args.token1.address,
                      fee: args.fee,
                      tickLower: args.tickLower,
                      tickUpper: args.tickUpper,
                      amount0Min: args.amount0Min,
                      amount1Min: args.amount1Min,
                      recipient: args.recipient,
                      deadline: args.deadline,
                      refundAsETH: args.refundAsETH,
                    },
                  ],
                }),
              ],
            ] as readonly [readonly `0x${string}`[]],
          } as const,
        }
      }

      return {
        multicall: null,
        migrate: {
          ...V3MigrateContractConfig(chainId),
          chainId,
          functionName: 'migrate',
          args: [
            {
              pair: args.pair,
              liquidityToMigrate: args.liquidityToMigrate.amount,
              percentageToMigrate: args.percentageToMigrate,
              token0: args.token0.address,
              token1: args.token1.address,
              fee: args.fee,
              tickLower: args.tickLower,
              tickUpper: args.tickUpper,
              amount0Min: args.amount0Min,
              amount1Min: args.amount1Min,
              recipient: args.recipient,
              deadline: args.deadline,
              refundAsETH: args.refundAsETH,
            },
          ],
        } as const satisfies UseSimulateContractParameters,
      }
    }, [args, chainId])

  const { data: migrateSimulation, isError: isMigrateError } =
    useSimulateContract({
      ...migrateContract,
      query: {
        enabled: Boolean(enabled && migrateContract),
      },
    })

  const { data: multicallSimulation, isError: isMulticallError } =
    useSimulateContract({
      ...multicallContract,
      query: {
        enabled: Boolean(enabled && multicallContract),
      },
    })

  const { refetchChain: refetchBalances } = useRefetchBalances()

  const simulation = migrateSimulation || multicallSimulation
  const isError = isMigrateError || isMulticallError

  const onSuccess = useCallback(
    (data: SendTransactionReturnType) => {
      if (!account) return

      sendAnalyticsEvent(LiquidityEventName.MIGRATE_LIQUIDITY_SUBMITTED, {
        action: `${LiquiditySource.V2}->${LiquiditySource.V3}`,
        label: `${args.token0?.symbol}/${args.token1?.symbol}`,
        ...trace,
      })

      const receipt = client.waitForTransactionReceipt({ hash: data })
      receipt.then(() => {
        refetchBalances(chainId)
      })

      const ts = new Date().getTime()
      void createToast({
        account,
        type: 'swap',
        chainId: chainId,
        txHash: data,
        promise: client.waitForTransactionReceipt({ hash: data }),
        summary: {
          pending: 'Migrating your liquidity',
          completed: 'Successfully migrated your liquidity',
          failed: 'Failed to migrate liquidity',
        },
        timestamp: ts,
        groupTimestamp: ts,
      })
    },
    [
      refetchBalances,
      account,
      chainId,
      client,
      trace,
      args.token0,
      args.token1,
    ],
  )

  const onError = useCallback((e: Error) => {
    if (e instanceof Error) {
      if (isUserRejectedError(e)) {
        return
      }

      logger.error(e, {
        location: 'useV3Migrate',
        action: 'mutationError',
      })
      createErrorToast(e.message, true)
    }
  }, [])

  const {
    mutateAsync: writeContractAsync,
    mutate: _,
    ...rest
  } = useWriteContract({
    mutation: {
      onSuccess,
      onError,
    },
  })

  const write = useMemo(() => {
    if (!simulation) return undefined

    return async (confirm?: () => void) => {
      try {
        await writeContractAsync(simulation.request)
        confirm?.()
      } catch {}
    }
  }, [simulation, writeContractAsync])

  return {
    ...rest,
    write,
    isError,
  }
}
