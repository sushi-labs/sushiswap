'use client'

import {
  SlippageToleranceStorageKey,
  TTLStorageKey,
  useDebounce,
} from '@sushiswap/hooks'
import { createErrorToast, createToast } from '@sushiswap/notifications'
import {
  LiquidityEventName,
  LiquiditySource,
  sendAnalyticsEvent,
  useTrace,
} from '@sushiswap/telemetry'
import {
  Button,
  CardCurrencyAmountItem,
  CardGroup,
  CardLabel,
  DialogFooter,
  Dots,
  List,
  Message,
} from '@sushiswap/ui'
import { useQueryClient } from '@tanstack/react-query'
import { type ReactElement, useMemo, useRef, useState } from 'react'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import { logger } from 'src/lib/logger'
import { onV4PositionFeesCollected } from 'src/lib/pool/v4'
import {
  removeSushiSwapV4LiquidityCallParameters,
  type SushiSwapV4Position,
} from 'src/lib/pool/v4/sdk'
import { isUserRejectedError } from 'src/lib/wagmi/errors'
import { useTransactionDeadline } from 'src/lib/wagmi/hooks/utils/hooks/use-transaction-deadline'
import { Checker } from 'src/lib/wagmi/systems/checker'
import { waitForSuccessfulReceipt } from 'src/lib/wagmi/transactions/wait-for-successful-receipt'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import { Percent } from 'sushi'
import {
  type EvmAddress,
  getEvmChainById,
  SUSHISWAP_V4_CL_POSITION_MANAGER,
  type SushiSwapV4ChainId,
} from 'sushi/evm'
import { isAddressEqual } from 'viem'
import { useCall, usePublicClient, useSendTransaction } from 'wagmi'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'
import { LiquidityPercentageInput } from '~evm/[chainId]/pool/_ui/liquidity-percentage-input'

interface V4RemoveLiquidityWidgetProps {
  chainId: SushiSwapV4ChainId
  tokenId: bigint
  owner: EvmAddress
  position: SushiSwapV4Position
  isPoolUnavailable?: boolean
  onRemoved: () => void
  onPendingChange: (pending: boolean) => void
}

export function V4RemoveLiquidityWidget({
  chainId,
  tokenId,
  owner,
  position,
  isPoolUnavailable = false,
  onRemoved,
  onPendingChange,
}: V4RemoveLiquidityWidgetProps): ReactElement {
  const [value, setValue] = useState('0')
  const submitting = useRef(false)
  const debouncedValue = useDebounce(value, 300)
  const { address: account, chain } = useConnection()
  const client = usePublicClient({ chainId })
  const queryClient = useQueryClient()
  const trace = useTrace()
  const { refetchChain: refetchBalances } = useRefetchBalances()
  const [slippageTolerance] = useSlippageTolerance(
    SlippageToleranceStorageKey.RemoveLiquidity,
  )
  const { data: deadline } = useTransactionDeadline({
    storageKey: TTLStorageKey.RemoveLiquidity,
    chainId,
  })
  const isOwner = Boolean(account && isAddressEqual(account, owner))
  const canSimulate =
    !isPoolUnavailable &&
    Boolean(client && account && isOwner && chain?.id === chainId) &&
    value === debouncedValue

  const liquidityPercentage = useMemo(
    () => new Percent({ numerator: value, denominator: 100 }),
    [value],
  )
  const removedPosition = useMemo(
    () => position.getPartialPosition(liquidityPercentage),
    [position, liquidityPercentage],
  )

  const removal = useMemo(() => {
    if (!canSimulate || !account || !removedPosition || !deadline) return
    const call = removeSushiSwapV4LiquidityCallParameters({
      position,
      tokenId,
      liquidityPercentage,
      slippageTolerance,
      deadline,
    })
    return {
      account,
      chainId,
      to: SUSHISWAP_V4_CL_POSITION_MANAGER[chainId],
      data: call.calldata,
      value: call.value,
    }
  }, [
    account,
    canSimulate,
    chainId,
    deadline,
    liquidityPercentage,
    position,
    removedPosition,
    slippageTolerance,
    tokenId,
  ])
  const simulation = useCall({
    ...removal,
    chainId,
    query: { enabled: Boolean(removal) },
  })

  const { mutate: sendTransaction, isPending } = useSendTransaction({
    mutation: {
      async onSuccess(hash, transaction) {
        const submittedBy =
          typeof transaction.account === 'string'
            ? transaction.account
            : transaction.account?.address
        const pair = `${position.pool.currency0.symbol}/${position.pool.currency1.symbol}`
        sendAnalyticsEvent(LiquidityEventName.REMOVE_LIQUIDITY_SUBMITTED, {
          chain_id: chainId,
          txHash: hash,
          address: submittedBy,
          source: LiquiditySource.V4,
          label: pair,
          ...trace,
        })

        const receipt = waitForSuccessfulReceipt(client, hash)
        const timestamp = Date.now()
        void createToast({
          account: submittedBy,
          type: 'burn',
          chainId,
          txHash: hash,
          promise: receipt,
          summary: {
            pending: `Removing liquidity from the ${pair} pool`,
            completed: `Removed liquidity from the ${pair} pool`,
            failed: 'Something went wrong when removing liquidity',
          },
          timestamp,
          groupTimestamp: timestamp,
        })

        try {
          await receipt
        } catch (error) {
          logger.error(error, {
            location: 'V4RemoveLiquidityWidget',
            action: 'waitForReceipt',
          })
          return
        }

        refetchBalances(chainId)
        onV4PositionFeesCollected(queryClient, { chainId, tokenId })
        void queryClient.invalidateQueries({
          queryKey: ['useV4Positions', { chainId }],
        })
        void queryClient.invalidateQueries({
          queryKey: [
            'useV4PoolSlot0',
            { chainId, poolId: position.pool.poolId },
          ],
        })
        void queryClient.invalidateQueries({
          queryKey: [
            'useV4PoolTicks',
            { chainId, poolId: position.pool.poolId },
          ],
        })
        onRemoved()
      },
      onError(error) {
        if (isUserRejectedError(error)) return
        logger.error(error, {
          location: 'V4RemoveLiquidityWidget',
          action: 'mutationError',
        })
        createErrorToast(error.message, true)
      },
      onSettled() {
        submitting.current = false
        onPendingChange(false)
      },
    },
  })

  const canSend =
    removal && simulation.isSuccess && !simulation.isFetching && !isPending

  return (
    <div className="flex flex-col gap-4">
      {isPoolUnavailable && (
        <Message size="sm" variant="warning">
          Pool state is unavailable. Refresh to try again.
        </Message>
      )}
      <LiquidityPercentageInput
        value={value}
        onChange={setValue}
        disabled={isPending || isPoolUnavailable}
      />
      <List className="!pt-0">
        <List.Control>
          <List.KeyValue flex title="Network">
            {getEvmChainById(chainId).name}
          </List.KeyValue>
          <List.KeyValue flex title="Slippage">
            {slippageTolerance.toPercentString()}
          </List.KeyValue>
        </List.Control>
      </List>
      {removedPosition && (
        <CardGroup>
          <CardLabel>Estimated amounts to receive</CardLabel>
          <CardCurrencyAmountItem
            unwrap={false}
            amount={removedPosition.amount0}
          />
          <CardCurrencyAmountItem
            unwrap={false}
            amount={removedPosition.amount1}
          />
          <p className="text-sm text-muted-foreground">
            Removing liquidity also collects all unclaimed fees for this
            position.
          </p>
        </CardGroup>
      )}
      <DialogFooter>
        <Checker.StockTokenRegion
          token0={position.pool.currency0}
          token1={position.pool.currency1}
        >
          <Checker.Connect namespace="evm" fullWidth>
            <Checker.Network fullWidth chainId={chainId}>
              <Checker.Guard
                guardWhen={!isOwner}
                guardText="Not the position owner"
              >
                <Button
                  fullWidth
                  size="xl"
                  loading={isPending || simulation.isFetching}
                  disabled={!canSend}
                  onClick={() => {
                    if (!canSend || submitting.current) return
                    submitting.current = true
                    onPendingChange(true)
                    sendTransaction(removal)
                  }}
                  testId="confirm-remove-liquidity"
                  type="button"
                >
                  {isPending ? (
                    <Dots>Confirm Remove</Dots>
                  ) : value === '0' ? (
                    'Enter Amount'
                  ) : !removedPosition ? (
                    'Amount too small'
                  ) : simulation.isError ? (
                    'Simulation failed'
                  ) : (
                    'Remove Liquidity'
                  )}
                </Button>
              </Checker.Guard>
            </Checker.Network>
          </Checker.Connect>
        </Checker.StockTokenRegion>
      </DialogFooter>
    </div>
  )
}
