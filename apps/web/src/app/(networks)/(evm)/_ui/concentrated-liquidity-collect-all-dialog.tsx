'use client'

import { createErrorToast, createToast } from '@sushiswap/notifications'
import { Button, Dots, Switch } from '@sushiswap/ui'
import { useQueryClient } from '@tanstack/react-query'
import type React from 'react'
import {
  type FC,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useTokenAmountDollarValues } from 'src/lib/hooks/use-token-amount-dollar-values'
import { logger } from 'src/lib/logger'
import {
  DialogConfirm,
  DialogProvider,
  DialogReview,
  DialogType,
  useDialog,
} from 'src/lib/transaction-dialog'
import { isUserRejectedError } from 'src/lib/wagmi/errors'
import type { ConcentratedLiquidityPositionWithV3Pool } from 'src/lib/wagmi/hooks/positions/types'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import { Amount, Fraction } from 'sushi'
import {
  EvmChainId,
  type EvmCurrency,
  EvmNative,
  isSushiSwapV3ChainId,
  NonfungiblePositionManager,
  SUSHISWAP_V3_POSITION_MANAGER,
  unwrapEvmToken,
} from 'sushi/evm'
import type { Hex, SendTransactionReturnType } from 'viem'
import {
  useCall,
  usePublicClient,
  useSendTransaction,
  useWaitForTransactionReceipt,
} from 'wagmi'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'
import { ClaimFeesReview } from './claim-fees-review'

interface ConcentratedLiquidityCollectAllDialog {
  positions: ConcentratedLiquidityPositionWithV3Pool[]
  chainId: EvmChainId
  account: `0x${string}` | undefined
  children?:
    | React.ReactNode
    | ((args: { amounts: Amount<EvmCurrency>[] }) => ReactNode)
}

export const ConcentratedLiquidityCollectAllDialog: FC<
  ConcentratedLiquidityCollectAllDialog
> = ({ positions, chainId, account, children }) => {
  return (
    <DialogProvider>
      <ConcentratedLiquidityCollectAllDialogContent
        positions={positions}
        chainId={chainId}
        account={account}
      >
        {children}
      </ConcentratedLiquidityCollectAllDialogContent>
    </DialogProvider>
  )
}

export const ConcentratedLiquidityCollectAllDialogContent: FC<
  ConcentratedLiquidityCollectAllDialog
> = ({ positions, chainId, account, children }) => {
  const { open: isOpen } = useDialog(DialogType.Review)
  const { chain } = useConnection()
  const client = usePublicClient()
  const queryClient = useQueryClient()
  const { refetchChain: refetchBalances } = useRefetchBalances()
  const [receiveWrapped, setReceiveWrapped] = useState(false)
  const isMounted = useRef(false)

  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])

  useEffect(() => {
    if (chainId === EvmChainId.ARC) {
      setReceiveWrapped(true)
    }
  }, [chainId])

  const nativeToken = useMemo(() => EvmNative.fromChainId(chainId), [chainId])

  const hasNativeToken = useMemo(() => {
    return positions.some(({ pool: { token0, token1 } }) => {
      if (!token0 || !token1 || !nativeToken) return false
      return (
        token0.address === nativeToken.wrap()?.address ||
        token1.address === nativeToken.wrap()?.address
      )
    })
  }, [positions, nativeToken])

  const positionsToCollect = useMemo(() => {
    return positions.flatMap((position) => {
      const { token0, token1 } = position.pool
      if (!token0 || !token1 || !position?.fees || !account) return []

      const expectedToken0 = receiveWrapped
        ? token0.wrap()
        : unwrapEvmToken(token0)
      const expectedToken1 = receiveWrapped
        ? token1.wrap()
        : unwrapEvmToken(token1)

      const feeValue0 = new Amount(expectedToken0, position.fees[0])
      const feeValue1 = new Amount(expectedToken1, position.fees[1])

      if (feeValue0.eq(0n) && feeValue1.eq(0n)) return []

      return [
        {
          tokenId: position.tokenId.toString(),
          expectedCurrencyOwed0: feeValue0,
          expectedCurrencyOwed1: feeValue1,
          recipient: account,
        },
      ]
    })
  }, [positions, receiveWrapped, account])

  const aggregatedAmounts = useMemo(() => {
    const aggregatedAmounts = new Map<string, Amount<EvmCurrency>>()

    positionsToCollect.forEach((position) => {
      const { expectedCurrencyOwed0, expectedCurrencyOwed1 } = position

      if (expectedCurrencyOwed0.gt(0n)) {
        const existing = aggregatedAmounts.get(
          expectedCurrencyOwed0.currency.id,
        )
        aggregatedAmounts.set(
          expectedCurrencyOwed0.currency.id,
          existing
            ? existing.add(expectedCurrencyOwed0)
            : expectedCurrencyOwed0,
        )
      }

      if (expectedCurrencyOwed1.gt(0n)) {
        const existing = aggregatedAmounts.get(
          expectedCurrencyOwed1.currency.id,
        )
        aggregatedAmounts.set(
          expectedCurrencyOwed1.currency.id,
          existing
            ? existing.add(expectedCurrencyOwed1)
            : expectedCurrencyOwed1,
        )
      }
    })

    return Array.from(aggregatedAmounts.values())
  }, [positionsToCollect])

  const feeValues = useTokenAmountDollarValues({
    chainId,
    amounts: aggregatedAmounts,
  })

  const prepare = useMemo(() => {
    if (!isSushiSwapV3ChainId(chainId)) return

    if (positionsToCollect.length === 0) return

    const { calldata, value } =
      NonfungiblePositionManager.collectCallParameters(positionsToCollect, {
        minimumAmountTolerance: new Fraction(1),
      })

    return {
      to: SUSHISWAP_V3_POSITION_MANAGER[chainId],
      data: calldata as Hex,
      value: BigInt(value),
      chainId,
    }
  }, [positionsToCollect, chainId])

  const onSuccess = useCallback(
    (hash: SendTransactionReturnType) => {
      const receipt = client.waitForTransactionReceipt({ hash })
      receipt.then(({ status }) => {
        refetchBalances(chainId)
        if (status === 'success') {
          void queryClient.invalidateQueries({
            queryKey: ['useConcentratedLiquidityPositions', { account }],
          })
        }
      })

      const ts = new Date().getTime()
      void createToast({
        account,
        type: 'claimRewards',
        chainId,
        txHash: hash,
        promise: receipt,
        summary: {
          pending: 'Collecting fees from all your pool positions',
          completed: 'Successfully collected fees from all your pool positions',
          failed: 'Something went wrong when trying to collect fees',
        },
        timestamp: ts,
        groupTimestamp: ts,
      })
    },
    [account, chainId, client, refetchBalances, queryClient],
  )

  const onError = useCallback((e: Error) => {
    if (isUserRejectedError(e)) {
      return
    }

    logger.error(e, {
      location: 'ConcentratedLiquidityCollectAllDialog',
      action: 'mutationError',
    })
    createErrorToast(e?.message, true)
  }, [])

  const { isError: isSimulationError } = useCall({
    ...prepare,
    chainId,
    query: {
      enabled: Boolean(isOpen && prepare && chainId === chain?.id),
    },
  })

  const {
    mutateAsync: sendTransactionAsync,
    isPending: isWritePending,
    data: hash,
  } = useSendTransaction({
    mutation: {
      onSuccess,
      onError,
    },
  })

  const { status } = useWaitForTransactionReceipt({
    chainId,
    hash,
  })

  const send = useMemo(() => {
    if (!prepare || isSimulationError) return undefined

    return async (confirm: () => void) => {
      try {
        await sendTransactionAsync(prepare)
        if (isMounted.current) confirm()
      } catch {}
    }
  }, [isSimulationError, prepare, sendTransactionAsync])

  return (
    <>
      <DialogReview>
        {({ confirm }) => (
          <>
            {typeof children === 'function'
              ? children({ amounts: aggregatedAmounts })
              : children}
            <ClaimFeesReview
              chainId={chainId}
              version="V3"
              amounts={aggregatedAmounts}
              feeValues={feeValues}
              options={
                hasNativeToken &&
                chainId !== EvmChainId.ARC && (
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-muted-foreground">
                      Receive {nativeToken?.wrap().symbol} instead of{' '}
                      {nativeToken?.symbol}
                    </span>
                    <Switch
                      checked={receiveWrapped}
                      onCheckedChange={setReceiveWrapped}
                    />
                  </div>
                )
              }
            >
              <Button
                fullWidth
                size="xl"
                loading={!send || isWritePending}
                onClick={() => send?.(confirm)}
                disabled={isSimulationError}
                testId="confirm-claim-fees"
                type="button"
              >
                {isSimulationError ? (
                  'Shoot! Something went wrong :('
                ) : isWritePending ? (
                  <Dots>Confirm Claim</Dots>
                ) : (
                  'Claim'
                )}
              </Button>
            </ClaimFeesReview>
          </>
        )}
      </DialogReview>
      <DialogConfirm
        chainId={chainId}
        status={status}
        testId="make-another-swap"
        buttonText="Close"
        txHash={hash}
        successMessage="You successfully claimed fees from all your positions"
      />
    </>
  )
}
