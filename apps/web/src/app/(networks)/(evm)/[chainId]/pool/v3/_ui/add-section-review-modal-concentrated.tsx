import { Cog6ToothIcon } from '@heroicons/react/24/outline'
import { SlippageToleranceStorageKey, TTLStorageKey } from '@sushiswap/hooks'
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
  IconButton,
  List,
  Message,
  SettingsModule,
  SettingsOverlay,
} from '@sushiswap/ui'
import { type FC, type ReactNode, useCallback, useMemo } from 'react'
import { ReviewAmountValue } from 'src/lib/components/review-amount-value'
import { ReviewDetailRow } from 'src/lib/components/review-detail-row'
import { Bound, NativeAddress } from 'src/lib/constants'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import { useTokenAmountDollarValues } from 'src/lib/hooks/use-token-amount-dollar-values'
import { logger } from 'src/lib/logger'
import {
  DialogConfirm,
  DialogProvider,
  DialogReview,
} from 'src/lib/transaction-dialog'
import { isUserRejectedError } from 'src/lib/wagmi/errors'
import { withArcPositionManagerRefund } from 'src/lib/wagmi/hooks/positions/arc-position-manager-refund'
import { getPositionNativePaymentCurrency } from 'src/lib/wagmi/hooks/positions/position-payment-currency'
import {
  getDefaultTTL,
  useTransactionDeadline,
} from 'src/lib/wagmi/hooks/utils/hooks/use-transaction-deadline'
import { Checker } from 'src/lib/wagmi/systems/checker'
import { waitForSuccessfulReceipt } from 'src/lib/wagmi/transactions/wait-for-successful-receipt'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import { Amount, formatPercent, formatUSD } from 'sushi'
import {
  type EvmChainId,
  type EvmCurrency,
  getEvmChainById,
  isSushiSwapV3ChainId,
  NonfungiblePositionManager,
  type Position,
  SUSHISWAP_V3_POSITION_MANAGER,
  type SushiSwapV3FeeAmount,
} from 'sushi/evm'
import type { Hex, SendTransactionReturnType } from 'viem'
import {
  type UseCallParameters,
  useCall,
  usePublicClient,
  useSendTransaction,
  useWaitForTransactionReceipt,
} from 'wagmi'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'
import type { useConcentratedDerivedMintInfo } from '~evm/[chainId]/_ui/concentrated-liquidity-provider'

interface AddSectionReviewModalConcentratedProps
  extends Pick<
    ReturnType<typeof useConcentratedDerivedMintInfo>,
    'noLiquidity' | 'position' | 'price' | 'pricesAtTicks' | 'ticksAtLimit'
  > {
  chainId: EvmChainId
  feeAmount: SushiSwapV3FeeAmount | undefined
  token0: EvmCurrency | undefined
  token1: EvmCurrency | undefined
  input0: Amount<EvmCurrency> | undefined
  input1: Amount<EvmCurrency> | undefined
  existingPosition: Position | undefined
  tokenId: number | string | undefined
  children: ReactNode
  onSuccess: () => void
  onLiquidityAdded?(): void
  successLink?: string
}

function formatRangePriceDetail(
  unitPriceUsd: number,
  priceDiff: number,
): string {
  const priceUsd = unitPriceUsd * (1 + (priceDiff || 0))
  return `${formatUSD(priceUsd)} (${formatPercent(priceDiff)})`
}

export const AddSectionReviewModalConcentrated: FC<
  AddSectionReviewModalConcentratedProps
> = ({
  chainId,
  feeAmount,
  token0,
  token1,
  input0,
  input1,
  children,
  noLiquidity,
  position,
  existingPosition,
  price,
  pricesAtTicks,
  ticksAtLimit,
  tokenId,
  onSuccess: onSubmitted,
  onLiquidityAdded,
  successLink,
}) => {
  const { address, chain } = useConnection()
  const { data: deadline } = useTransactionDeadline({
    storageKey: TTLStorageKey.AddLiquidity,
    chainId,
  })
  const [slippageTolerance] = useSlippageTolerance(
    SlippageToleranceStorageKey.AddLiquidity,
  )
  const { [Bound.LOWER]: priceLower, [Bound.UPPER]: priceUpper } = pricesAtTicks
  const client = usePublicClient({ chainId })

  const trace = useTrace()

  const isSorted = token0 && token1 && token0.wrap().sortsBefore(token1.wrap())
  const leftPrice = useMemo(
    () => (isSorted ? priceLower : priceUpper?.invert()),
    [isSorted, priceLower, priceUpper],
  )
  const rightPrice = useMemo(
    () => (isSorted ? priceUpper : priceLower?.invert()),
    [isSorted, priceLower, priceUpper],
  )
  const midPrice = useMemo(
    () => (isSorted ? price : price?.invert()),
    [isSorted, price],
  )
  const [isLeftAtLimit, isRightAtLimit] = useMemo(() => {
    return isSorted
      ? [ticksAtLimit[Bound.LOWER], ticksAtLimit[Bound.UPPER]]
      : [[ticksAtLimit[Bound.UPPER], ticksAtLimit[Bound.LOWER]]]
  }, [isSorted, ticksAtLimit])

  const [minPriceDiff, maxPriceDiff] = useMemo(() => {
    if (!midPrice || !token0 || !token1 || !leftPrice || !rightPrice)
      return [0, 0]
    const min = +leftPrice?.toString({ fixed: 4 })
    const cur = +midPrice?.toString({ fixed: 4 })
    const max = +rightPrice?.toString({ fixed: 4 })

    return [(min - cur) / cur, (max - cur) / cur]
  }, [leftPrice, midPrice, rightPrice, token0, token1])

  const fiatAmounts = useMemo(
    () =>
      token0 && token1
        ? [Amount.fromHuman(token0, '1'), Amount.fromHuman(token1, '1')]
        : [],
    [token0, token1],
  )
  const fiatAmountsAsNumber = useTokenAmountDollarValues({
    chainId,
    amounts: fiatAmounts,
  })

  const { refetchChain: refetchBalances } = useRefetchBalances()

  const hasExistingPosition = !!existingPosition
  const hasZeroLiquidity = position?.liquidity === 0n

  const onSuccess = useCallback(
    (hash: SendTransactionReturnType) => {
      onSubmitted()

      if (!token0 || !token1) return

      sendAnalyticsEvent(LiquidityEventName.ADD_LIQUIDITY_SUBMITTED, {
        chain_id: chainId,
        address,
        txHash: hash,
        source: LiquiditySource.V3,
        label: [token0.symbol, token1.symbol].join('/'),
        token0_address:
          token0.type === 'native' ? NativeAddress : token0.address,
        token0_amount: input0?.amount,
        token1_address:
          token1.type === 'native' ? NativeAddress : token1.address,
        token1_amount: input1?.amount,
        create_pool: noLiquidity,
        ...trace,
      })

      const receiptPromise = waitForSuccessfulReceipt(client, hash)
        .finally(() => refetchBalances(chainId))
        .then((receipt) => {
          onLiquidityAdded?.()
          return receipt
        })

      const ts = new Date().getTime()
      void createToast({
        account: address,
        type: 'mint',
        chainId,
        txHash: hash,
        promise: receiptPromise,
        summary: {
          pending: noLiquidity
            ? `Creating the ${token0.symbol}/${token1.symbol} liquidity pool`
            : `Adding liquidity to the ${token0.symbol}/${token1.symbol} pair`,
          completed: noLiquidity
            ? `Created the ${token0.symbol}/${token1.symbol} liquidity pool`
            : `Successfully added liquidity to the ${token0.symbol}/${token1.symbol} pair`,
          failed: noLiquidity
            ? 'Something went wrong when trying to create the pool'
            : 'Something went wrong when adding liquidity',
        },
        timestamp: ts,
        groupTimestamp: ts,
      })
    },
    [
      refetchBalances,
      onSubmitted,
      onLiquidityAdded,
      token0,
      token1,
      address,
      chainId,
      client,
      noLiquidity,
      trace,
      input0,
      input1,
    ],
  )

  const onError = useCallback((e: Error) => {
    if (isUserRejectedError(e)) {
      return
    }

    logger.error(e, {
      location: 'AddSectionReviewModalConcentrated',
      action: 'mutationError',
    })
    createErrorToast(e?.message, true)
  }, [])

  const prepare = useMemo(() => {
    if (
      !chainId ||
      !address ||
      !token0 ||
      !token1 ||
      !isSushiSwapV3ChainId(chainId) ||
      !position ||
      hasZeroLiquidity ||
      !deadline
    )
      return undefined

    const useNative = getPositionNativePaymentCurrency(token0, token1)
    const { calldata, value } =
      hasExistingPosition && tokenId
        ? NonfungiblePositionManager.addCallParameters(position, {
            tokenId,
            slippageTolerance,
            deadline: deadline.toString(),
            useNative,
          })
        : NonfungiblePositionManager.addCallParameters(position, {
            slippageTolerance,
            recipient: address,
            deadline: deadline.toString(),
            useNative,
            createPool: noLiquidity,
          })

    const positionManager = SUSHISWAP_V3_POSITION_MANAGER[chainId]
    const payment = withArcPositionManagerRefund({
      chainId,
      positionManager,
      calldata: calldata as Hex,
      value: BigInt(value),
    })

    return {
      to: positionManager,
      account: address,
      chainId,
      data: payment.calldata,
      value: payment.value,
    } as const satisfies UseCallParameters
  }, [
    address,
    chainId,
    deadline,
    hasExistingPosition,
    hasZeroLiquidity,
    noLiquidity,
    position,
    slippageTolerance,
    token0,
    token1,
    tokenId,
  ])

  const { isError: isSimulationError } = useCall({
    ...(prepare as NonNullable<typeof prepare>),
    query: { enabled: Boolean(prepare && chainId === chain?.id) },
  })

  const {
    mutateAsync: sendTransactionAsync,
    isPending: isWritePending,
    data,
  } = useSendTransaction({
    mutation: {
      onSuccess,
      onError,
    },
  })

  const send = useMemo(() => {
    if (!prepare || isSimulationError) return undefined

    return async (confirm: () => void) => {
      try {
        await sendTransactionAsync(prepare)
        confirm()
      } catch {}
    }
  }, [sendTransactionAsync, isSimulationError, prepare])

  const { status } = useWaitForTransactionReceipt({ chainId, hash: data })

  return (
    <DialogProvider>
      <DialogReview>
        {({ confirm }) => (
          <>
            {children}
            <DialogContent className="max-h-[80vh]" hideClose>
              <div className="flex justify-between">
                <DialogHeader>
                  <DialogTitle>
                    {token0?.symbol}/{token1?.symbol}
                  </DialogTitle>
                  <DialogDescription>
                    {' '}
                    {noLiquidity ? 'Create liquidity pool' : 'Add liquidity'}
                  </DialogDescription>
                </DialogHeader>
                <SettingsOverlay
                  options={{
                    slippageTolerance: {
                      storageKey: SlippageToleranceStorageKey.AddLiquidity,
                      title: 'Add Liquidity Slippage',
                    },
                    transactionDeadline: {
                      storageKey: TTLStorageKey.AddLiquidity,
                      defaultValue: getDefaultTTL(chainId).toString(),
                    },
                  }}
                  modules={[
                    SettingsModule.SlippageTolerance,
                    SettingsModule.TransactionDeadline,
                  ]}
                >
                  <IconButton
                    name="Settings"
                    icon={Cog6ToothIcon}
                    variant="ghost"
                    className="-mt-1"
                  />
                </SettingsOverlay>
              </div>
              {/* 176px is sum of header, footer, padding, and gap */}
              <div className="flex flex-col gap-4 overflow-y-auto max-h-[calc(80vh-176px)] scroll">
                {hasZeroLiquidity && (
                  <Message size="sm" variant="warning">
                    This deposit rounds to zero liquidity. Adjust the amount or
                    price range.
                  </Message>
                )}
                <List className="!pt-0">
                  {(input0 || input1) && (
                    <List.Control className="!rounded-2xl !bg-transparent !px-3 !py-2">
                      {[input0, input1].map((amount) =>
                        amount ? (
                          <ReviewDetailRow
                            key={amount.currency.id}
                            title={'You add'}
                          >
                            <ReviewAmountValue>
                              <div className="flex items-center gap-2">
                                {amount.toSignificant(6)}{' '}
                                <Currency.Icon
                                  currency={amount.currency}
                                  width={18}
                                  height={18}
                                />
                                {amount.currency.symbol}
                              </div>
                            </ReviewAmountValue>
                          </ReviewDetailRow>
                        ) : null,
                      )}
                    </List.Control>
                  )}
                  <List.Control className="border-transparent !bg-transparent !px-0">
                    <ReviewDetailRow title="Network">
                      {getEvmChainById(chainId).name}
                    </ReviewDetailRow>
                    {feeAmount && (
                      <ReviewDetailRow title="Fee Tier">
                        {`${+feeAmount / 10000}%`}
                      </ReviewDetailRow>
                    )}
                    <ReviewDetailRow
                      title="Minimum Price"
                      explanation={`Your position will be 100% composed of ${input0?.currency.symbol} at this price`}
                    >
                      <ReviewAmountValue
                        secondaryValue={
                          isLeftAtLimit
                            ? undefined
                            : formatRangePriceDetail(
                                fiatAmountsAsNumber[0],
                                minPriceDiff,
                              )
                        }
                      >
                        {isLeftAtLimit ? (
                          '0'
                        ) : (
                          <FormattedNumber
                            number={leftPrice?.toSignificant(6)}
                          />
                        )}{' '}
                        {token1?.symbol}
                      </ReviewAmountValue>
                    </ReviewDetailRow>
                    <ReviewDetailRow
                      title={noLiquidity ? 'Starting Price' : 'Market Price'}
                      explanation={
                        noLiquidity
                          ? 'Starting price as determined by you'
                          : 'Current price as determined by the ratio of the pool'
                      }
                    >
                      <ReviewAmountValue usdValue={fiatAmountsAsNumber[0] ?? 0}>
                        <FormattedNumber number={midPrice?.toSignificant(6)} />{' '}
                        {token1?.symbol}
                      </ReviewAmountValue>
                    </ReviewDetailRow>
                    <ReviewDetailRow
                      title="Maximum Price"
                      explanation={`Your position will be 100% composed of ${token1?.symbol} at this price`}
                    >
                      <ReviewAmountValue
                        secondaryValue={
                          isRightAtLimit
                            ? undefined
                            : formatRangePriceDetail(
                                fiatAmountsAsNumber[0],
                                maxPriceDiff,
                              )
                        }
                      >
                        {isRightAtLimit ? (
                          '∞'
                        ) : (
                          <FormattedNumber
                            number={rightPrice?.toSignificant(6)}
                          />
                        )}{' '}
                        {token1?.symbol}
                      </ReviewAmountValue>
                    </ReviewDetailRow>
                    <ReviewDetailRow title="Slippage">
                      {slippageTolerance.toPercentString()}
                    </ReviewDetailRow>
                  </List.Control>
                </List>
              </div>
              <DialogFooter>
                <Checker.Connect namespace="evm" fullWidth>
                  <Button
                    size="xl"
                    fullWidth
                    loading={(!send && !hasZeroLiquidity) || isWritePending}
                    onClick={() => send?.(confirm)}
                    disabled={!send}
                    testId="confirm-add-liquidity"
                    type="button"
                  >
                    {isSimulationError ? (
                      'Shoot! Something went wrong :('
                    ) : isWritePending ? (
                      <Dots>Confirm Add</Dots>
                    ) : (
                      'Add Liquidity'
                    )}
                  </Button>
                </Checker.Connect>
              </DialogFooter>
            </DialogContent>
          </>
        )}
      </DialogReview>
      <DialogConfirm
        chainId={chainId}
        status={status}
        testId="add-concentrated-liquidity-confirmation-modal"
        successMessage={`You successfully added liquidity to the ${token0?.symbol}/${token1?.symbol} pair`}
        txHash={data}
        buttonLink={successLink}
        buttonText="View your position"
      />
    </DialogProvider>
  )
}
