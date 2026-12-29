'use client'

import { createErrorToast, createToast } from '@sushiswap/notifications'
import {
  LiquidityEventName,
  LiquiditySource,
  sendAnalyticsEvent,
  useTrace,
} from '@sushiswap/telemetry'
import {
  Button,
  Currency,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Dots,
  FormattedNumber,
  List,
  Message,
} from '@sushiswap/ui'
import { useQueryClient } from '@tanstack/react-query'
import { getConnection } from '@wagmi/core'
import {
  type ReactElement,
  type ReactNode,
  useCallback,
  useRef,
  useState,
} from 'react'
import { ReviewAmountValue } from 'src/lib/components/review-amount-value'
import { ReviewDetailRow } from 'src/lib/components/review-detail-row'
import { NativeAddress } from 'src/lib/constants'
import { logger } from 'src/lib/logger'
import { getDisplayedRange } from 'src/lib/pool/cl'
import { onV4PositionFeesCollected } from 'src/lib/pool/v4'
import { addSushiSwapV4LiquidityCallParameters } from 'src/lib/pool/v4/sdk'
import {
  DialogConfirm,
  DialogProvider,
  DialogReview,
} from 'src/lib/transaction-dialog'
import {
  getGasBalanceReserve,
  getSpendableNativeBalance,
} from 'src/lib/wagmi/components/web3-input/currency/native-balance-reserve'
import { isUserRejectedError } from 'src/lib/wagmi/errors'
import { usePermit2PermitBatch } from 'src/lib/wagmi/hooks/approvals/hooks/use-permit2-permit-batch'
import { Checker } from 'src/lib/wagmi/systems/checker'
import { waitForSuccessfulReceipt } from 'src/lib/wagmi/transactions/wait-for-successful-receipt'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import { Amount, formatPercent, type Percent, shortenAddress } from 'sushi'
import {
  type EvmCurrency,
  getEvmChainById,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_POSITION_MANAGER,
  type SushiSwapV4ChainId,
  sushiSwapV4CLPoolManagerAbi_getSlot0,
  sushiSwapV4CLPoolManagerAbi_InitializeEvent,
  sushiSwapV4CLPositionManagerAbi_initializePool,
  sushiSwapV4CLPositionManagerAbi_multicall,
  sushiSwapV4CLPositionManagerAbi_Transfer,
} from 'sushi/evm'
import {
  decodeFunctionResult,
  isAddressEqual,
  parseEventLogs,
  type SendTransactionReturnType,
  zeroAddress,
} from 'viem'
import { useConfig, usePublicClient, useSendTransaction } from 'wagmi'
import { useAmountBalance } from '~evm/_common/ui/balance-provider/use-balance'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'
import type { V4DerivedMintInfo } from './use-v4-derived-mint-info'

interface V4AddLiquidityReviewModalProps {
  chainId: SushiSwapV4ChainId
  currencyA: EvmCurrency | undefined
  currencyB: EvmCurrency | undefined
  derived: Pick<
    V4DerivedMintInfo,
    | 'position'
    | 'price'
    | 'pricesAtTicks'
    | 'ticksAtLimit'
    | 'invertPrice'
    | 'createPool'
  >
  /** The most of each currency the position may take, to permit. */
  maxAmounts: readonly Amount<EvmCurrency>[]
  deadline: bigint | undefined
  slippageTolerance: Percent
  /** Increases this position; mints a new one when unset. */
  tokenId?: bigint
  children: ReactNode
  onSuccess(): void
  successLink?: string
  successLinkText?: string
}

export function V4AddLiquidityReviewModal({
  chainId,
  currencyA,
  currencyB,
  derived: {
    position,
    price,
    pricesAtTicks,
    ticksAtLimit,
    invertPrice,
    createPool,
  },
  maxAmounts,
  deadline,
  slippageTolerance,
  tokenId,
  children,
  onSuccess: onConfirmed,
  successLink,
  successLinkText = 'View positions',
}: V4AddLiquidityReviewModalProps): ReactElement {
  const { address, chain, connector } = useConnection()
  const config = useConfig()
  const client = usePublicClient({ chainId })
  const trace = useTrace()
  const [confirmation, setConfirmation] = useState<{
    hash: SendTransactionReturnType
    status: 'success' | 'error'
    confirmedHash?: SendTransactionReturnType
    href?: string
    message?: string
  }>()
  const [isPreparingTransaction, setPreparingTransaction] = useState(false)
  const preparing = useRef(false)
  const positionManager = SUSHISWAP_V4_CL_POSITION_MANAGER[chainId]

  const permit = usePermit2PermitBatch({
    chainId,
    owner: address,
    spender: positionManager,
    amounts: maxAmounts,
    deadline,
  })

  const native =
    position?.pool.currency0.type === 'native'
      ? position.pool.currency0
      : undefined
  const { data: nativeBalance } = useAmountBalance(native)

  const maxNativeAmount = native
    ? (maxAmounts.find(({ currency }) => currency.isSame(native))?.amount ?? 0n)
    : 0n
  const insufficientNativeBalance = Boolean(
    native &&
      nativeBalance &&
      maxNativeAmount >
        getSpendableNativeBalance(
          nativeBalance.amount,
          getGasBalanceReserve(native),
        ),
  )
  const canSubmit =
    Boolean(
      client && address && position && deadline && position.liquidity > 0n,
    ) &&
    !(createPool && tokenId !== undefined) &&
    chain?.id === chainId &&
    (maxNativeAmount === 0n || Boolean(nativeBalance)) &&
    !insufficientNativeBalance

  const { refetch: refetchPermit } = permit
  const { refetchChain: refetchBalances } = useRefetchBalances()
  const queryClient = useQueryClient()

  const trackSubmission = useCallback(
    (hash: SendTransactionReturnType) => {
      if (!client || !currencyA || !currencyB || !position || !address) return

      const pair = `${currencyA.symbol}/${currencyB.symbol}`
      const { currency0, currency1 } = position.pool
      const { amount0, amount1 } = position.mintAmounts
      sendAnalyticsEvent(LiquidityEventName.ADD_LIQUIDITY_SUBMITTED, {
        chain_id: chainId,
        address,
        txHash: hash,
        source: LiquiditySource.V4,
        label: [currencyA.symbol, currencyB.symbol].join('/'),
        token0_address:
          currency0.type === 'native' ? NativeAddress : currency0.address,
        token0_amount: amount0,
        token1_address:
          currency1.type === 'native' ? NativeAddress : currency1.address,
        token1_amount: amount1,
        create_pool: createPool,
        ...trace,
      })

      // Rejects if the transaction reverts or is replaced
      const receipt = waitForSuccessfulReceipt(client, hash)
      void receipt.then(
        (confirmed) => {
          onConfirmed()
          refetchBalances(chainId)
          void refetchPermit()

          const poolId = position.pool.poolId
          void queryClient.invalidateQueries({
            queryKey: ['useV4PoolSlot0', { chainId, poolId }],
          })
          void queryClient.invalidateQueries({
            queryKey: ['useV4PoolTicks', { chainId, poolId }],
          })

          if (tokenId !== undefined) {
            setConfirmation({
              hash,
              status: 'success',
              confirmedHash: confirmed.transactionHash,
              message: `You successfully added liquidity to the ${pair} pool`,
            })
            onV4PositionFeesCollected(queryClient, { chainId, tokenId })
            return
          }

          void queryClient.invalidateQueries({
            queryKey: ['useV4Positions', { chainId, account: address }],
          })
          const initialized =
            createPool &&
            parseEventLogs({
              abi: sushiSwapV4CLPoolManagerAbi_InitializeEvent,
              logs: confirmed.logs.filter((log) =>
                isAddressEqual(log.address, position.pool.poolManager),
              ),
            }).some(({ args }) => args.id === poolId)

          const transfer = parseEventLogs({
            abi: sushiSwapV4CLPositionManagerAbi_Transfer,
            logs: confirmed.logs.filter((log) =>
              isAddressEqual(log.address, positionManager),
            ),
          }).find(
            ({ args }) =>
              isAddressEqual(args.from, zeroAddress) &&
              isAddressEqual(args.to, address),
          )
          const chainKey = getEvmChainById(chainId).key
          setConfirmation({
            hash,
            status: 'success',
            confirmedHash: confirmed.transactionHash,
            // Newly created pools can take time to appear in the index.
            href:
              !createPool && transfer
                ? `/${chainKey}/pool/v4/${poolId}/${transfer.args.id}`
                : undefined,
            message: initialized
              ? `You created the ${pair} pool and added its first position`
              : `You successfully added liquidity to the ${pair} pool`,
          })
        },
        () => setConfirmation({ hash, status: 'error' }),
      )

      const ts = Date.now()
      void createToast({
        account: address,
        type: 'mint',
        chainId,
        txHash: hash,
        promise: receipt,
        summary: {
          pending: createPool
            ? `Creating the ${pair} pool and adding liquidity`
            : `Adding liquidity to the ${pair} pool`,
          completed: `Added liquidity to the ${pair} pool`,
          failed: 'Something went wrong when adding liquidity',
        },
        timestamp: ts,
        groupTimestamp: ts,
      })
    },
    [
      onConfirmed,
      currencyA,
      currencyB,
      chainId,
      address,
      trace,
      client,
      refetchBalances,
      refetchPermit,
      queryClient,
      tokenId,
      position,
      positionManager,
      createPool,
    ],
  )

  const onError = useCallback((e: Error) => {
    if (isUserRejectedError(e)) return
    logger.error(e, {
      location: 'V4AddLiquidityReviewModal',
      action: 'mutationError',
    })
    createErrorToast(e?.message, true)
  }, [])

  const {
    mutateAsync: sendTransactionAsync,
    isPending: isWritePending,
    data: hash,
  } = useSendTransaction({ mutation: { onError } })

  const result = confirmation?.hash === hash ? confirmation : undefined
  const status = result?.status ?? 'pending'
  const isAwaitingReceipt = Boolean(hash && !result)
  const isSubmitting =
    isPreparingTransaction || permit.isSigning || isWritePending
  const positionLink =
    status === 'success' ? (result?.href ?? successLink) : undefined

  // Prices are shown as currencyA in currencyB, as entered
  const {
    minPrice: leftPrice,
    maxPrice: rightPrice,
    minAtLimit: leftAtLimit,
    maxAtLimit: rightAtLimit,
  } = getDisplayedRange(pricesAtTicks, ticksAtLimit, invertPrice)
  const midPrice = invertPrice ? price?.invert() : price

  function assertSameWallet(): void {
    const current = getConnection(config)
    if (
      !address ||
      !connector ||
      !current.address ||
      current.chainId !== chainId ||
      current.connector?.uid !== connector.uid ||
      !isAddressEqual(current.address, address)
    ) {
      throw new Error('Wallet or network changed. Review the deposit again.')
    }
  }

  async function submit(confirm: () => void): Promise<void> {
    if (
      !canSubmit ||
      isAwaitingReceipt ||
      !client ||
      !address ||
      !position ||
      !deadline ||
      preparing.current
    )
      return
    preparing.current = true
    setPreparingTransaction(true)
    try {
      assertSameWallet()
      const permit2 = await permit.sign()
      assertSameWallet()
      const { calldata, value } = addSushiSwapV4LiquidityCallParameters({
        position,
        slippageTolerance,
        deadline,
        ...(tokenId === undefined
          ? { recipient: address, createPool }
          : { tokenId }),
        ...(permit2 ? { permit2 } : {}),
      })
      const transaction = {
        to: positionManager,
        account: address,
        chainId,
        data: calldata,
        value,
      }
      if (createPool) {
        const poolId = position.pool.poolId
        const [sqrtPriceX96] = await client.readContract({
          address: SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
          abi: sushiSwapV4CLPoolManagerAbi_getSlot0,
          functionName: 'getSlot0',
          args: [poolId],
        })
        if (sqrtPriceX96 !== 0n) {
          void queryClient.invalidateQueries({
            queryKey: ['useV4PoolSlot0', { chainId, poolId }],
          })
          throw new Error(
            'This pool was just created. Review the current pool price to add liquidity.',
          )
        }
        const { data } = await client.call(transaction)
        const results = data
          ? decodeFunctionResult({
              abi: sushiSwapV4CLPositionManagerAbi_multicall,
              functionName: 'multicall',
              data,
            })
          : []
        // The position manager can return a sentinel when
        // initialization fails without reverting the whole call.
        if (
          !results[0] ||
          decodeFunctionResult({
            abi: sushiSwapV4CLPositionManagerAbi_initializePool,
            functionName: 'initializePool',
            data: results[0],
          }) !== position.pool.tickCurrent
        ) {
          throw new Error(
            'Could not initialize the pool at the reviewed starting price.',
          )
        }
      } else {
        await client.call(transaction)
      }
      assertSameWallet()
      // The send mutation reports submission errors.
      try {
        const submittedHash = await sendTransactionAsync(transaction)
        trackSubmission(submittedHash)
        confirm()
      } catch {}
    } catch (error) {
      onError(
        error instanceof Error
          ? error
          : new Error('Could not prepare the liquidity transaction'),
      )
    } finally {
      preparing.current = false
      setPreparingTransaction(false)
    }
  }

  return (
    <DialogProvider>
      <DialogReview>
        {({ confirm }) => (
          <>
            {children}
            <DialogContent
              className="max-h-[80vh]"
              hideClose={isSubmitting}
              onEscapeKeyDown={(event) => {
                if (preparing.current) event.preventDefault()
              }}
              onInteractOutside={(event) => {
                if (preparing.current) event.preventDefault()
              }}
            >
              <DialogHeader>
                <DialogTitle>
                  {currencyA?.symbol}/{currencyB?.symbol}
                </DialogTitle>
                <DialogDescription>
                  {createPool
                    ? 'Create pool and add liquidity'
                    : 'Add liquidity'}
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-4 overflow-y-auto max-h-[calc(80vh-176px)]">
                <List className="!pt-0">
                  <List.Control className="!rounded-2xl !bg-transparent !px-3 !py-2">
                    {maxAmounts
                      .filter(({ amount }) => amount > 0n)
                      .map((maximum) => {
                        const expected = position
                          ? new Amount(
                              maximum.currency,
                              maximum.currency.isSame(position.pool.currency0)
                                ? position.mintAmounts.amount0
                                : position.mintAmounts.amount1,
                            )
                          : undefined
                        return (
                          <ReviewDetailRow
                            key={maximum.currency.id}
                            title="You add"
                          >
                            <ReviewAmountValue
                              secondaryValue={`Max ${maximum.toSignificant(6)} ${maximum.currency.symbol}`}
                            >
                              <span className="flex items-center gap-2">
                                {expected?.toSignificant(6) ?? '0'}
                                <Currency.Icon
                                  currency={maximum.currency}
                                  width={18}
                                  height={18}
                                />
                                {maximum.currency.symbol}
                              </span>
                            </ReviewAmountValue>
                          </ReviewDetailRow>
                        )
                      })}
                  </List.Control>
                  <List.Control className="border-transparent !bg-transparent !px-0">
                    <ReviewDetailRow title="Network">
                      {getEvmChainById(chainId).name}
                    </ReviewDetailRow>
                    {position ? (
                      <ReviewDetailRow title="Fee Tier">
                        {position.pool.isDynamicFee
                          ? 'Dynamic'
                          : formatPercent(position.pool.fee / 1_000_000)}
                      </ReviewDetailRow>
                    ) : null}
                    {position && position.pool.hooks !== zeroAddress && (
                      <ReviewDetailRow title="Hook">
                        <a
                          className="break-all text-right text-xs underline"
                          href={getEvmChainById(chainId).getAccountUrl(
                            position.pool.hooks,
                          )}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {shortenAddress(position.pool.hooks)}
                        </a>
                      </ReviewDetailRow>
                    )}
                    <ReviewDetailRow
                      title="Minimum Price"
                      explanation={`Your position will be 100% ${currencyA?.symbol} at this price`}
                    >
                      <ReviewAmountValue>
                        {leftAtLimit ? (
                          '0'
                        ) : (
                          <FormattedNumber
                            number={leftPrice?.toSignificant(6)}
                          />
                        )}{' '}
                        {currencyB?.symbol}
                      </ReviewAmountValue>
                    </ReviewDetailRow>
                    <ReviewDetailRow
                      title={createPool ? 'Starting Price' : 'Market Price'}
                    >
                      <ReviewAmountValue>
                        <FormattedNumber number={midPrice?.toSignificant(6)} />{' '}
                        {currencyB?.symbol}
                      </ReviewAmountValue>
                    </ReviewDetailRow>
                    <ReviewDetailRow
                      title="Maximum Price"
                      explanation={`Your position will be 100% ${currencyB?.symbol} at this price`}
                    >
                      <ReviewAmountValue>
                        {rightAtLimit ? (
                          '∞'
                        ) : (
                          <FormattedNumber
                            number={rightPrice?.toSignificant(6)}
                          />
                        )}{' '}
                        {currencyB?.symbol}
                      </ReviewAmountValue>
                    </ReviewDetailRow>
                    <ReviewDetailRow title="Slippage">
                      {slippageTolerance.toPercentString()}
                    </ReviewDetailRow>
                  </List.Control>
                </List>
              </div>
              {insufficientNativeBalance ? (
                <Message size="sm" variant="warning">
                  Reduce the deposit to cover the maximum {native?.symbol}{' '}
                  amount and network fees.
                </Message>
              ) : null}
              <DialogFooter>
                <Checker.Connect namespace="evm" fullWidth>
                  <Checker.Network fullWidth chainId={chainId}>
                    {permit.isPermitRequired === undefined ? (
                      <Button
                        size="xl"
                        fullWidth
                        type="button"
                        loading={!permit.isError}
                        onClick={() => void refetchPermit()}
                      >
                        {permit.isError
                          ? 'Retry checking Permit2 allowance'
                          : 'Checking allowance'}
                      </Button>
                    ) : (
                      <Button
                        size="xl"
                        fullWidth
                        loading={isSubmitting}
                        disabled={
                          !canSubmit || isSubmitting || isAwaitingReceipt
                        }
                        onClick={() => void submit(confirm)}
                        testId="confirm-add-liquidity"
                        type="button"
                      >
                        {isSubmitting ? (
                          <Dots>
                            {createPool ? 'Confirm Creation' : 'Confirm Add'}
                          </Dots>
                        ) : createPool ? (
                          'Create Pool'
                        ) : (
                          'Add Liquidity'
                        )}
                      </Button>
                    )}
                  </Checker.Network>
                </Checker.Connect>
              </DialogFooter>
            </DialogContent>
          </>
        )}
      </DialogReview>
      <DialogConfirm
        chainId={chainId}
        status={status}
        testId="add-v4-liquidity-confirmation-modal"
        successMessage={result?.message}
        txHash={result?.confirmedHash ?? hash}
        buttonLink={positionLink}
        buttonText={
          result?.href
            ? 'View your position'
            : positionLink
              ? successLinkText
              : 'Close'
        }
      />
    </DialogProvider>
  )
}
