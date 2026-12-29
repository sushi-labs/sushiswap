'use client'

import {
  isSmartPoolChainId,
  type VaultV1,
} from '@sushiswap/graph-client/data-api'
import { SlippageToleranceStorageKey } from '@sushiswap/hooks'
import { createErrorToast, createToast } from '@sushiswap/notifications'
import {
  Button,
  Currency,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Dots,
  List,
} from '@sushiswap/ui'
import { type FC, type ReactNode, useCallback, useMemo, useState } from 'react'
import { APPROVE_TAG_ADD_STEER } from 'src/lib/constants'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import { steerPeripheryAbi } from 'src/lib/steer/abi/steer-periphery'
import { STEER_PERIPHERY_ADDRESS } from 'src/lib/steer/config'
import { useSteerAccountPosition } from 'src/lib/steer/hooks/use-steer-account-position'
import {
  DialogConfirm,
  DialogProvider,
  DialogReview,
} from 'src/lib/transaction-dialog'
import { useApproved } from 'src/lib/wagmi/systems/checker/provider'
import { waitForSuccessfulReceipt } from 'src/lib/wagmi/transactions/wait-for-successful-receipt'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import { Amount, formatUSD, subtractSlippage } from 'sushi'
import { getEvmChainById } from 'sushi/evm'
import { type SendTransactionReturnType, UserRejectedRequestError } from 'viem'
import {
  type UseSimulateContractParameters,
  usePublicClient,
  useSimulateContract,
  useWriteContract,
} from 'wagmi'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'
import { useTokenAmountDollarValues } from '../../../../../lib/hooks'
import { useSteerPositionAddDerivedInfo } from './steer-position-add-provider'

interface SteerPositionAddReviewModalProps {
  vault: VaultV1
  onSuccess: () => void
  onConfirmed?: () => void
  successLink?: string
  children: ReactNode
}

export const SteerPositionAddReviewModal: FC<
  SteerPositionAddReviewModalProps
> = ({ vault, onSuccess: onSubmitted, onConfirmed, successLink, children }) => {
  const { currencies, parsedAmounts } = useSteerPositionAddDerivedInfo({
    vault,
  })

  const client = usePublicClient({ chainId: vault.chainId })
  const { address, chain } = useConnection()
  const [receiptStatus, setReceiptStatus] = useState<
    'pending' | 'success' | 'error'
  >('pending')
  const [slippagePercent] = useSlippageTolerance(
    SlippageToleranceStorageKey.AddLiquidity,
  )
  const { approved } = useApproved(APPROVE_TAG_ADD_STEER)

  const { data: accountPosition, refetch: refetchPosition } =
    useSteerAccountPosition({
      account: address,
      vaultId: vault.id,
    })
  const accountPositionAmountsArray = useMemo(() => {
    if (!currencies || !accountPosition) return null

    const token0Amount = new Amount(
      currencies.CURRENCY_A,
      accountPosition.token0Balance,
    )
    const token1Amount = new Amount(
      currencies.CURRENCY_B,
      accountPosition.token1Balance,
    )

    return [token0Amount, token1Amount]
  }, [accountPosition, currencies])
  const accountPositionValues = useTokenAmountDollarValues({
    chainId: vault.chainId,
    amounts: accountPositionAmountsArray,
  })
  const accountPositionValue = useMemo(
    () => accountPositionValues.reduce((acc, cur) => acc + cur, 0),
    [accountPositionValues],
  )

  const parsedAmountsArray = useMemo(
    () =>
      parsedAmounts
        ? [parsedAmounts?.CURRENCY_A, parsedAmounts?.CURRENCY_B]
        : null,
    [parsedAmounts],
  )
  const depositValues = useTokenAmountDollarValues({
    chainId: vault.chainId,
    amounts: parsedAmountsArray,
  })
  const depositValue = depositValues.reduce((sum, value) => sum + value, 0)
  const newPositionValue =
    accountPosition && parsedAmounts
      ? accountPositionValue + depositValue
      : null

  const { refetchChain: refetchBalances } = useRefetchBalances()

  const onSuccess = useCallback(
    (hash: SendTransactionReturnType) => {
      onSubmitted()
      setReceiptStatus('pending')
      const receipt = waitForSuccessfulReceipt(client, hash)

      void receipt.then(
        () => {
          setReceiptStatus('success')
          void refetchPosition()
          onConfirmed?.()
          refetchBalances(vault.chainId)
        },
        () => setReceiptStatus('error'),
      )

      const ts = Date.now()
      void createToast({
        account: address,
        type: 'mint',
        chainId: vault.chainId,
        txHash: hash,
        promise: receipt,
        summary: {
          pending: `Adding liquidity to the ${vault.token0.symbol}/${vault.token1.symbol} Liquidity Vault`,
          completed: `Successfully added liquidity to the ${vault.token0.symbol}/${vault.token1.symbol} Liquidity Vault`,
          failed: 'Something went wrong when adding liquidity',
        },
        timestamp: ts,
        groupTimestamp: ts,
      })
    },
    [
      refetchBalances,
      refetchPosition,
      client,
      address,
      vault.chainId,
      vault.token0.symbol,
      vault.token1.symbol,
      onSubmitted,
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
      !address ||
      !currencies ||
      !parsedAmounts ||
      !isSmartPoolChainId(vault.chainId)
    )
      return undefined

    return {
      address: STEER_PERIPHERY_ADDRESS[vault.chainId],
      abi: steerPeripheryAbi,
      chainId: vault.chainId,
      functionName: 'deposit',
      args: [
        vault.address,
        parsedAmounts.CURRENCY_A.amount,
        parsedAmounts.CURRENCY_B.amount,
        subtractSlippage(parsedAmounts.CURRENCY_A, slippagePercent.toNumber())
          .amount,
        subtractSlippage(parsedAmounts.CURRENCY_B, slippagePercent.toNumber())
          .amount,
        address,
      ],
    } satisfies UseSimulateContractParameters
  }, [
    address,
    vault.chainId,
    currencies,
    parsedAmounts,
    slippagePercent,
    vault.address,
  ])

  const { data: simulation, isError } = useSimulateContract({
    ...prepare,
    query: {
      enabled: Boolean(approved && vault.chainId === chain?.id),
    },
  })

  const {
    mutateAsync: writeContractAsync,
    isPending: isWritePending,
    data: hash,
  } = useWriteContract({
    mutation: {
      onMutate: () => onSuccess,
      onSuccess: (hash, _request, handleSubmission) => handleSubmission?.(hash),
      onError,
    },
  })

  const isConfirming = Boolean(hash && receiptStatus === 'pending')
  const write = useMemo(() => {
    if (!simulation || isConfirming) return undefined

    return async (confirm: () => void) => {
      try {
        await writeContractAsync(simulation.request)

        confirm()
      } catch {}
    }
  }, [writeContractAsync, simulation, isConfirming])

  return (
    <DialogProvider>
      <DialogReview>
        {({ confirm }) => (
          <>
            {children}
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{vault.strategy}</DialogTitle>
                <DialogDescription>Add liquidity</DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-4">
                <List className="!pt-0">
                  <List.Control>
                    <List.KeyValue flex title="Network">
                      {getEvmChainById(vault.chainId).name}
                    </List.KeyValue>
                  </List.Control>
                </List>
                <List className="!pt-0">
                  <List.Control>
                    {(accountPosition?.steerTokenBalance ?? 0n) > 0n && (
                      <List.KeyValue flex title="Current Position Value">
                        {formatUSD(accountPositionValue)}
                      </List.KeyValue>
                    )}
                    <List.KeyValue flex title="New Position Value">
                      {newPositionValue === null
                        ? '—'
                        : formatUSD(newPositionValue)}
                    </List.KeyValue>
                  </List.Control>
                </List>
                <List className="!pt-0">
                  <List.Control>
                    {currencies && parsedAmounts && (
                      <>
                        <List.KeyValue
                          flex
                          title={`${currencies.CURRENCY_A.symbol}`}
                        >
                          <div className="flex items-center gap-2">
                            <Currency.Icon
                              currency={currencies.CURRENCY_A}
                              width={18}
                              height={18}
                            />
                            {parsedAmounts.CURRENCY_A?.toSignificant(6)}{' '}
                            {currencies.CURRENCY_A.symbol}
                          </div>
                        </List.KeyValue>

                        <List.KeyValue
                          flex
                          title={`${currencies.CURRENCY_B.symbol}`}
                        >
                          <div className="flex items-center gap-2">
                            <Currency.Icon
                              currency={currencies.CURRENCY_B}
                              width={18}
                              height={18}
                            />
                            {parsedAmounts.CURRENCY_B.toSignificant(6)}{' '}
                            {currencies.CURRENCY_B.symbol}
                          </div>
                        </List.KeyValue>
                      </>
                    )}
                  </List.Control>
                </List>
              </div>
              <DialogFooter>
                <Button
                  size="xl"
                  fullWidth
                  loading={!write || isWritePending}
                  onClick={() => write?.(confirm)}
                  testId="confirm-add-liquidity"
                  type="button"
                >
                  {isError ? (
                    'Shoot! Something went wrong :('
                  ) : isWritePending ? (
                    <Dots>Confirm Add</Dots>
                  ) : (
                    'Add Liquidity'
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </>
        )}
      </DialogReview>
      <DialogConfirm
        chainId={vault.chainId}
        status={receiptStatus}
        testId="add-concentrated-liquidity-confirmation-modal"
        successMessage={`You successfully added liquidity to the ${vault.token0.symbol}/${vault.token1.symbol} pair`}
        txHash={hash}
        buttonLink={successLink}
        buttonText="View your position"
      />
    </DialogProvider>
  )
}
