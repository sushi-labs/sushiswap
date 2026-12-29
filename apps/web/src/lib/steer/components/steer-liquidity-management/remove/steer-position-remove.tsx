'use client'

import { Cog6ToothIcon } from '@heroicons/react/24/outline'
import {
  isSmartPoolChainId,
  type VaultV1,
} from '@sushiswap/graph-client/data-api'
import { SlippageToleranceStorageKey, useDebounce } from '@sushiswap/hooks'
import { createErrorToast, createToast } from '@sushiswap/notifications'
import {
  Button,
  Card,
  CardCurrencyAmountItem,
  CardGroup,
  CardLabel,
  classNames,
  IconButton,
  SettingsModule,
  SettingsOverlay,
  Slider,
} from '@sushiswap/ui'
import { type FC, useCallback, useMemo, useRef, useState } from 'react'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import { steerMultiPositionManagerAbi } from 'src/lib/steer/abi/steer-multi-position-manager'
import { useSteerAccountPosition } from 'src/lib/steer/hooks'
import { Connect } from 'src/lib/wagmi/systems/checker/connect'
import { Network } from 'src/lib/wagmi/systems/checker/network'
import { StockTokenRegion } from 'src/lib/wagmi/systems/checker/stock-token-region'
import { waitForSuccessfulReceipt } from 'src/lib/wagmi/transactions/wait-for-successful-receipt'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import { Amount, Percent, subtractSlippage } from 'sushi'
import { EvmToken } from 'sushi/evm'
import { type SendTransactionReturnType, UserRejectedRequestError } from 'viem'
import {
  type UseSimulateContractParameters,
  usePublicClient,
  useSimulateContract,
  useWriteContract,
} from 'wagmi'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'

interface SteerPositionRemoveProps {
  vault: VaultV1
  onConfirmed?: () => void
}

export const SteerPositionRemove: FC<SteerPositionRemoveProps> = ({
  vault,
  onConfirmed,
}) => {
  const client = usePublicClient({ chainId: vault.chainId })
  const { address: account, chain } = useConnection()
  const formRef = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState<string>('0')
  const [slippagePercent] = useSlippageTolerance(
    SlippageToleranceStorageKey.RemoveLiquidity,
  )
  const debouncedValue = useDebounce(value, 300)

  const {
    data: position,
    isLoading: isPositionLoading,
    refetch: refetchPosition,
  } = useSteerAccountPosition({ account, vaultId: vault.id })

  const [token0, token1] = useMemo(() => {
    const token0 = new EvmToken(vault.token0)
    const token1 = new EvmToken(vault.token1)

    return [token0, token1]
  }, [vault])

  const tokenAmountsTotal = useMemo(() => {
    const token0Amount = new Amount(token0, position?.token0Balance || 0n)
    const token1Amount = new Amount(token1, position?.token1Balance || 0n)

    return [token0Amount, token1Amount]
  }, [position, token0, token1])

  const tokenAmountsDiscounted = useMemo(() => {
    const liquidityPercentage = new Percent({
      numerator: debouncedValue,
      denominator: 100,
    })
    const token0Amount = new Amount(
      token0,
      liquidityPercentage.mul(tokenAmountsTotal[0].amount).quotient,
    )
    const token1Amount = new Amount(
      token1,
      liquidityPercentage.mul(tokenAmountsTotal[1].amount).quotient,
    )
    const steerTokenAmount = liquidityPercentage.mul(
      position?.steerTokenBalance || 0n,
    ).quotient

    return { token0Amount, token1Amount, steerTokenAmount }
  }, [position, tokenAmountsTotal, debouncedValue, token0, token1])

  const { refetchChain: refetchBalances } = useRefetchBalances()

  const onSuccess = useCallback(
    async (hash: SendTransactionReturnType) => {
      if (!onConfirmed) setValue('0')
      const receipt = waitForSuccessfulReceipt(client, hash)

      const ts = Date.now()
      void createToast({
        account,
        type: 'burn',
        chainId: vault.chainId,
        txHash: hash,
        promise: receipt,
        summary: {
          pending: `Removing liquidity from the ${token0.symbol}/${token1.symbol} Liquidity Vault`,
          completed: `Successfully removed liquidity from the ${token0.symbol}/${token1.symbol} Liquidity Vault`,
          failed: 'Something went wrong when removing liquidity',
        },
        timestamp: ts,
        groupTimestamp: ts,
      })

      try {
        await receipt
      } catch {
        return
      }

      void refetchPosition()
      if (formRef.current) onConfirmed?.()
      refetchBalances(vault.chainId)
    },
    [
      refetchBalances,
      refetchPosition,
      client,
      account,
      vault.chainId,
      token0.symbol,
      token1.symbol,
      onConfirmed,
    ],
  )

  const onError = useCallback((e: Error) => {
    if (!(e.cause instanceof UserRejectedRequestError)) {
      createErrorToast(e?.message, true)
    }
  }, [])

  const prepare = useMemo(() => {
    if (
      !account ||
      !position ||
      position?.steerTokenBalance === 0n ||
      !tokenAmountsDiscounted ||
      !isSmartPoolChainId(vault.chainId)
    )
      return undefined

    return {
      address: vault.address,
      chainId: vault.chainId,
      abi: steerMultiPositionManagerAbi,
      functionName: 'withdraw',
      args: [
        tokenAmountsDiscounted.steerTokenAmount,
        subtractSlippage(
          tokenAmountsDiscounted.token0Amount,
          slippagePercent.toNumber(),
        ).amount,
        subtractSlippage(
          tokenAmountsDiscounted.token1Amount,
          slippagePercent.toNumber(),
        ).amount,
        account,
      ],
    } satisfies UseSimulateContractParameters
  }, [
    account,
    vault.chainId,
    position,
    slippagePercent,
    tokenAmountsDiscounted,
    vault.address,
  ])

  const { data: simulation } = useSimulateContract({
    ...prepare,
    query: {
      enabled: prepare && vault.chainId === chain?.id,
    },
  })

  const { mutateAsync: writeContractAsync, isPending: isWritePending } =
    useWriteContract({
      mutation: {
        onMutate: () => onSuccess,
        onSuccess: (hash, _request, handleSubmission) =>
          handleSubmission?.(hash),
        onError,
      },
    })

  const write = useMemo(() => {
    if (!simulation) return undefined

    return async () => {
      try {
        await writeContractAsync(simulation.request)
      } catch {}
    }
  }, [simulation, writeContractAsync])

  return (
    <div
      ref={formRef}
      className={classNames(
        isPositionLoading || position?.steerTokenBalance === 0n
          ? 'opacity-40 pointer-events-none'
          : '',
        'flex flex-col gap-4',
      )}
    >
      <div className="p-3 pb-2 space-y-2 overflow-hidden bg-white border rounded-xl dark:bg-secondary border-accent">
        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <p className="py-1 text-3xl text-primary">{value}%</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={value === '25' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setValue('25')}
              testId="liquidity-25"
            >
              25%
            </Button>
            <Button
              variant={value === '50' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setValue('50')}
              testId="liquidity-50"
            >
              50%
            </Button>
            <Button
              variant={value === '75' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setValue('75')}
              testId="liquidity-75"
            >
              75%
            </Button>
            <Button
              variant={value === '100' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setValue('100')}
              testId="liquidity-max"
            >
              Max
            </Button>
            <SettingsOverlay
              options={{
                slippageTolerance: {
                  storageKey: SlippageToleranceStorageKey.RemoveLiquidity,
                  title: 'Remove Liquidity Slippage',
                },
              }}
              modules={[SettingsModule.SlippageTolerance]}
            >
              <IconButton
                size="sm"
                name="Settings"
                icon={Cog6ToothIcon}
                variant="ghost"
                className="!rounded-xl"
              />
            </SettingsOverlay>
          </div>
        </div>
        <div className="px-1 pt-2 pb-3">
          <Slider
            value={[Math.max(1, Number(value))]}
            onValueChange={([percentage]) => setValue(String(percentage))}
            thumbAriaLabel="Percentage to withdraw"
            min={1}
            max={100}
            step={1}
            className="cursor-pointer"
          />
        </div>
      </div>
      <Card variant="outline" className="p-6 space-y-6">
        <CardGroup>
          <CardLabel>{"You'll"} receive</CardLabel>
          <CardCurrencyAmountItem
            amount={tokenAmountsTotal?.[0].mul(value).div(100)}
          />
          <CardCurrencyAmountItem
            amount={tokenAmountsTotal?.[1].mul(value).div(100)}
          />
        </CardGroup>
      </Card>
      <StockTokenRegion token0={token0} token1={token1}>
        <Connect testId="connect" fullWidth variant="outline" size="xl">
          <Network
            testId="switch-network"
            fullWidth
            variant="outline"
            size="xl"
            chainId={vault.chainId}
          >
            <Button
              size="xl"
              loading={isWritePending}
              disabled={+value === 0 || !write}
              fullWidth
              onClick={write}
              testId="remove-or-add-steer-liquidity"
            >
              {+value === 0 ? 'Enter Amount' : 'Remove'}
            </Button>
          </Network>
        </Connect>
      </StockTokenRegion>
    </div>
  )
}
