'use client'

import { Cog6ToothIcon } from '@heroicons/react/24/outline'
import { SlippageToleranceStorageKey } from '@sushiswap/hooks'
import { createToast } from '@sushiswap/notifications'
import { sendAnalyticsEvent, ZapEventName } from '@sushiswap/telemetry'
import {
  Button,
  classNames,
  DialogTrigger,
  Dots,
  FormSection,
  IconButton,
  Message,
  SettingsModule,
  SettingsOverlay,
} from '@sushiswap/ui'
import {
  type FC,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { PriceImpactWarning } from 'src/app/(networks)/_ui/price-impact-warning'
import { SlippageWarning } from 'src/app/(networks)/_ui/slippage-warning'
import { isZapSupportedChainId } from 'src/config'
import {
  LiquidityDepositDivider,
  LiquidityDepositInput,
} from 'src/lib/components/liquidity-deposit-input'
import { APPROVE_TAG_ZAP_LEGACY, Bound, Field } from 'src/lib/constants'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import { useV3Zap } from 'src/lib/hooks/use-v3-zap'
import { warningSeverity } from 'src/lib/swap/warning-severity'
import { Web3Input } from 'src/lib/wagmi/components/web3-input'
import { useConcentratedPositionOwner } from 'src/lib/wagmi/hooks/positions/hooks/use-concentrated-position-owner'
import {
  Checker,
  SLIPPAGE_WARNING_THRESHOLD,
} from 'src/lib/wagmi/systems/checker'
import {
  useApproved,
  withCheckerRoot,
} from 'src/lib/wagmi/systems/checker/provider'
import { getDisplayAddress } from 'src/lib/wallet/get-display-address'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import { Amount, Percent } from 'sushi'
import {
  defaultCurrency,
  type EvmCurrency,
  isEvmWNativeSupported,
  type Position,
  SUSHISWAP_V3_POSITION_MANAGER,
  type SushiSwapV3ChainId,
  type SushiSwapV3FeeAmount,
  TickMath,
} from 'sushi/evm'
import type { SendTransactionReturnType } from 'viem'
import { useEstimateGas, usePublicClient, useSendTransaction } from 'wagmi'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'
import {
  useConcentratedDerivedMintInfo,
  useConcentratedMintActionHandlers,
  useConcentratedMintState,
} from '~evm/[chainId]/_ui/concentrated-liquidity-provider'
import { ToggleZapCard } from '../../_ui/toggle-zap-card'
import { AddSectionReviewModalConcentrated } from './add-section-review-modal-concentrated'
import { V3ZapInfoCard } from './v3-zap-info-card'

interface ConcentratedLiquidityWidget {
  chainId: SushiSwapV3ChainId
  account: string | undefined
  token0: EvmCurrency | undefined
  token1: EvmCurrency | undefined
  feeAmount: SushiSwapV3FeeAmount | undefined
  setToken0?(token: EvmCurrency): void
  setToken1?(token: EvmCurrency): void
  tokensLoading: boolean
  tokenId: number | string | undefined
  existingPosition: Position | undefined
  onPositionIncreased?(): void
  onChange?(val: string, input: 'a' | 'b'): void
  successLink?: string
  withTitleAndDescription?: boolean
}

export const ConcentratedLiquidityWidget: FC<ConcentratedLiquidityWidget> = (
  props,
) => {
  const {
    chainId,
    account,
    feeAmount,
    token0,
    token1,
    tokenId,
    existingPosition,
    withTitleAndDescription = true,
  } = props

  const [isZapModeEnabled, setIsZapModeEnabled] = useState(false)

  const { data: owner, isInitialLoading: isOwnerLoading } =
    useConcentratedPositionOwner({ chainId, tokenId })

  const { isConnecting } = useConnection()
  const isOwner = owner === account

  const derivedMintInfo = useConcentratedDerivedMintInfo({
    chainId,
    account,
    token0,
    token1,
    baseToken: token0,
    feeAmount,
    existingPosition,
  })

  // An arbitrarily picked threshold to show a warning when the current price is close to the min or max tick
  const extremeTickBound = useMemo(() => {
    const tickCurrent = derivedMintInfo.pool?.tickCurrent
    if (!tickCurrent) return undefined

    const closeToMinTick =
      tickCurrent <= TickMath.MIN_TICK + 1500 ? Bound.LOWER : undefined
    const closeToMaxTick =
      tickCurrent >= TickMath.MAX_TICK - 1500 ? Bound.UPPER : undefined

    return closeToMinTick ?? closeToMaxTick ?? undefined
  }, [derivedMintInfo.pool])

  const { outOfRange, invalidRange, pool } = derivedMintInfo

  const isZapSupported = Boolean(
    isZapSupportedChainId(chainId) && !existingPosition && !tokenId && pool,
  )

  const widget = (
    <div className={classNames('flex flex-col gap-4')}>
      {existingPosition && !isOwner && !isOwnerLoading && !isConnecting ? (
        <Message size="sm" variant="destructive">
          You are not the owner of this LP position. You will not be able to
          withdraw the liquidity from this position unless you own the following
          address: {owner && getDisplayAddress(owner)}
        </Message>
      ) : null}
      {outOfRange ? (
        <Message size="sm" variant="warning">
          Your position will not earn fees or be used in trades until the market
          price moves into your range.
        </Message>
      ) : null}

      {invalidRange ? (
        <Message size="sm" variant="warning">
          Invalid range selected. The minimum price must be lower than the
          maximum price.
        </Message>
      ) : null}

      {isZapSupported ? (
        <ToggleZapCard
          checked={isZapModeEnabled}
          onCheckedChange={setIsZapModeEnabled}
        />
      ) : null}

      {extremeTickBound ? (
        <Message size="sm" variant="warning">
          The pool's current price is close to the{' '}
          {extremeTickBound === Bound.LOWER ? 'minimum' : 'maximum'} allowed by
          the protocol. It might not reflect the true market price and could
          lead to a loss of funds if liquidity is provided. Please double-check
          if the price is accurate before proceeding.
        </Message>
      ) : null}

      {isZapModeEnabled ? (
        <ZapWidgetContent
          {...props}
          isLoading={isOwnerLoading || derivedMintInfo.isInitialLoading}
          derivedMintInfo={derivedMintInfo}
        />
      ) : (
        <WidgetContent
          {...props}
          isLoading={isOwnerLoading || derivedMintInfo.isInitialLoading}
          derivedMintInfo={derivedMintInfo}
        />
      )}
    </div>
  )

  if (withTitleAndDescription)
    return (
      <FormSection
        title={
          <div className="relative w-full">
            <div>Liquidity</div>
            <SettingsOverlay
              options={{
                slippageTolerance: {
                  storageKey: SlippageToleranceStorageKey.AddLiquidity,
                  title: 'Add Liquidity Slippage',
                },
              }}
              modules={[SettingsModule.SlippageTolerance]}
            >
              <IconButton
                size="sm"
                name="Settings"
                icon={Cog6ToothIcon}
                variant="ghost"
                className="absolute -top-3 right-0"
              />
            </SettingsOverlay>
          </div>
        }
        description={
          <div className="max-w-[90%] flex flex-1">
            Depending on your range, the supplied tokens for this position will
            not always be a 50:50 ratio.
          </div>
        }
      >
        {widget}
      </FormSection>
    )

  return widget
}

interface WidgetContentProps extends ConcentratedLiquidityWidget {
  derivedMintInfo: ReturnType<typeof useConcentratedDerivedMintInfo>
  isLoading: boolean
}

const WidgetContent: FC<WidgetContentProps> = ({
  chainId,
  feeAmount,
  token0,
  token1,
  setToken0,
  setToken1,
  tokensLoading,
  tokenId,
  existingPosition,
  onPositionIncreased,
  onChange,
  successLink,
  derivedMintInfo: {
    dependentField,
    parsedAmounts,
    noLiquidity,
    depositADisabled,
    depositBDisabled,
    ticks,
    invalidPool,
    invalidRange,
    position,
    price,
    ticksAtLimit,
    pricesAtTicks,
  },
  isLoading,
}) => {
  const depositForm = useRef<HTMLDivElement>(null)
  const [slippagePercent] = useSlippageTolerance(
    SlippageToleranceStorageKey.AddLiquidity,
  )
  const { onFieldAInput, onFieldBInput } = useConcentratedMintActionHandlers()
  const { independentField, typedValue } = useConcentratedMintState()

  const formattedAmounts = {
    [independentField]: typedValue,
    [dependentField]: parsedAmounts[dependentField]?.toSignificant(6) ?? '',
  }

  const _onFieldAInput = useCallback(
    (val: string) => {
      onFieldAInput(val, noLiquidity)
      if (onChange) {
        onChange(val, 'a')
      }
    },
    [noLiquidity, onChange, onFieldAInput],
  )

  const _onFieldBInput = useCallback(
    (val: string) => {
      onFieldBInput(val, noLiquidity)
      if (onChange) {
        onChange(val, 'b')
      }
    },
    [noLiquidity, onChange, onFieldBInput],
  )

  const amounts = useMemo(() => {
    const amounts = []
    if (!depositADisabled) amounts.push(parsedAmounts[Field.CURRENCY_A])
    if (!depositBDisabled) amounts.push(parsedAmounts[Field.CURRENCY_B])
    return amounts
  }, [depositADisabled, depositBDisabled, parsedAmounts])
  const { [Bound.LOWER]: tickLower, [Bound.UPPER]: tickUpper } = ticks
  return (
    <div
      ref={depositForm}
      className={classNames(
        !isLoading &&
          (tickLower === undefined ||
            tickUpper === undefined ||
            invalidPool ||
            invalidRange)
          ? 'opacity-40 pointer-events-none'
          : '',
        'flex flex-col gap-4',
      )}
    >
      <LiquidityDepositInput
        locked={depositADisabled && !depositBDisabled}
        id="add-liquidity-token0"
        chainId={chainId}
        value={formattedAmounts[Field.CURRENCY_A]}
        onChange={_onFieldAInput}
        onSelect={setToken0}
        currency={token0}
        disabled={depositADisabled}
        loading={tokensLoading || isLoading}
        allowNative={isEvmWNativeSupported(chainId)}
      />
      <LiquidityDepositDivider />
      <LiquidityDepositInput
        locked={depositBDisabled && !depositADisabled}
        id="add-liquidity-token1"
        chainId={chainId}
        value={formattedAmounts[Field.CURRENCY_B]}
        onChange={_onFieldBInput}
        onSelect={setToken1}
        currency={token1}
        loading={tokensLoading || isLoading}
        disabled={depositBDisabled}
        allowNative={isEvmWNativeSupported(chainId)}
      />

      <Checker.StockTokenRegion token0={token0} token1={token1}>
        <Checker.Connect namespace="evm" fullWidth>
          <Checker.Network fullWidth chainId={chainId}>
            <Checker.Amounts fullWidth chainId={chainId} amounts={amounts}>
              <Checker.Guard
                guardWhen={position?.liquidity === 0n}
                guardText="Amount too small for this range"
              >
                <Checker.Slippage
                  fullWidth
                  slippageTolerance={slippagePercent}
                  text="Continue With High Slippage"
                >
                  <Checker.ApproveERC20
                    fullWidth
                    id="approve-erc20-0"
                    amount={parsedAmounts[Field.CURRENCY_A]}
                    contract={SUSHISWAP_V3_POSITION_MANAGER[chainId]}
                    enabled={!depositADisabled}
                  >
                    <Checker.ApproveERC20
                      fullWidth
                      id="approve-erc20-1"
                      amount={parsedAmounts[Field.CURRENCY_B]}
                      contract={SUSHISWAP_V3_POSITION_MANAGER[chainId]}
                      enabled={!depositBDisabled}
                    >
                      <AddSectionReviewModalConcentrated
                        chainId={chainId}
                        feeAmount={feeAmount}
                        token0={token0}
                        token1={token1}
                        input0={parsedAmounts[Field.CURRENCY_A]}
                        input1={parsedAmounts[Field.CURRENCY_B]}
                        position={position}
                        noLiquidity={noLiquidity}
                        price={price}
                        pricesAtTicks={pricesAtTicks}
                        ticksAtLimit={ticksAtLimit}
                        tokenId={tokenId}
                        existingPosition={existingPosition}
                        onLiquidityAdded={() => {
                          // A dismissed form's receipt can arrive after another form opens.
                          if (
                            depositForm.current &&
                            existingPosition &&
                            tokenId
                          )
                            onPositionIncreased?.()
                        }}
                        onSuccess={() => {
                          _onFieldAInput('')
                          _onFieldBInput('')
                        }}
                        successLink={successLink}
                      >
                        <DialogTrigger asChild>
                          <Button
                            fullWidth
                            size="xl"
                            testId="add-liquidity-preview"
                            disabled={!position}
                          >
                            Preview
                          </Button>
                        </DialogTrigger>
                      </AddSectionReviewModalConcentrated>
                    </Checker.ApproveERC20>
                  </Checker.ApproveERC20>
                </Checker.Slippage>
              </Checker.Guard>
            </Checker.Amounts>
          </Checker.Network>
        </Checker.Connect>
      </Checker.StockTokenRegion>
    </div>
  )
}

const ZapWidgetContent = withCheckerRoot(
  ({
    chainId,
    tokensLoading,
    derivedMintInfo: {
      ticks,
      invalidPool,
      invalidRange,
      depositADisabled,
      depositBDisabled,
      pool,
    },
    isLoading,
  }: WidgetContentProps) => {
    const { [Bound.LOWER]: tickLower, [Bound.UPPER]: tickUpper } = ticks

    const client = usePublicClient()

    const { address, chain } = useConnection()

    const [slippageTolerance] = useSlippageTolerance(
      SlippageToleranceStorageKey.AddLiquidity,
    )

    const [inputAmount, setInputAmount] = useState('')
    const [inputCurrency, _setInputCurrency] = useState<EvmCurrency>(
      defaultCurrency[chainId],
    )

    const setInputCurrency = useCallback((currency: EvmCurrency) => {
      _setInputCurrency(currency)
      setInputAmount('')
    }, [])

    const parsedInputAmount = useMemo(
      () =>
        Amount.tryFromHuman(inputCurrency, inputAmount) ||
        new Amount(inputCurrency, 0n),
      [inputAmount, inputCurrency],
    )

    const {
      data: zapResponse,
      isLoading: isZapLoading,
      isError: isZapError,
      error: zapError,
    } = useV3Zap({
      chainId,
      sender: address,
      amountIn: parsedInputAmount,
      slippage: slippageTolerance,
      ticks: tickLower && tickUpper ? [tickLower, tickUpper] : undefined,
      pool: pool || undefined,
    })

    useEffect(() => {
      if (!zapError) return

      sendAnalyticsEvent(ZapEventName.ZAP_ERROR, {
        error: zapError.message,
      })
    }, [zapError])

    const { approved } = useApproved(APPROVE_TAG_ZAP_LEGACY)

    const {
      data: estGas,
      isError: isEstGasError,
      error: estGasError,
    } = useEstimateGas({
      chainId,
      account: address,
      to: zapResponse?.tx.to,
      data: zapResponse?.tx.data,
      value: zapResponse?.tx.value,
      query: {
        enabled: Boolean(approved && address && zapResponse?.tx),
      },
    })

    useEffect(() => {
      if (!estGasError) return

      sendAnalyticsEvent(ZapEventName.ZAP_ESTIMATE_GAS_CALL_FAILED, {
        error: estGasError.message,
      })
    }, [estGasError])

    const preparedTx = useMemo(() => {
      return zapResponse && estGas
        ? { ...zapResponse.tx, gas: estGas }
        : undefined
    }, [zapResponse, estGas])

    const { refetchChain: refetchBalances } = useRefetchBalances()

    const onSuccess = useCallback(
      async (hash: SendTransactionReturnType) => {
        if (!chain || !pool) return

        setInputAmount('')

        const promise = client.waitForTransactionReceipt({ hash })
        promise.then(() => {
          refetchBalances(chain.id)
        })

        sendAnalyticsEvent(ZapEventName.ZAP_SIGNED, {
          txHash: hash,
        })

        const ts = new Date().getTime()
        void createToast({
          account: address,
          type: 'mint',
          chainId: chain.id,
          txHash: hash,
          promise: promise,
          summary: {
            pending: `Zapping into the ${pool.token0.symbol}/${pool.token1.symbol} pool`,
            completed: `Successfully zapped into the ${pool.token0.symbol}/${pool.token1.symbol} pool`,
            failed: `Something went wrong when zapping into the ${pool.token0.symbol}/${pool.token1.symbol} pool`,
          },
          timestamp: ts,
          groupTimestamp: ts,
        })

        const receipt = await promise
        if (receipt.status === 'success') {
          sendAnalyticsEvent(ZapEventName.ZAP_TRANSACTION_COMPLETED, {
            txHash: hash,
            from: receipt.from,
            chain_id: chain.id,
          })
        } else {
          sendAnalyticsEvent(ZapEventName.ZAP_TRANSACTION_FAILED, {
            txHash: hash,
            from: receipt.from,
            chain_id: chain.id,
          })
        }
      },
      [refetchBalances, client, chain, address, pool],
    )

    const { mutate: sendTransaction, isPending: isWritePending } =
      useSendTransaction({
        mutation: { onSuccess },
      })

    const [checked, setChecked] = useState(false)

    const showPriceImpactWarning = useMemo(() => {
      const priceImpactSeverity = warningSeverity(
        typeof zapResponse?.priceImpact === 'number'
          ? new Percent({
              numerator: zapResponse.priceImpact,
              denominator: 10_000n,
            })
          : undefined,
      )
      return priceImpactSeverity > 3
    }, [zapResponse?.priceImpact])

    const showSlippageWarning = useMemo(() => {
      return !slippageTolerance.lt(SLIPPAGE_WARNING_THRESHOLD)
    }, [slippageTolerance])

    return (
      <div
        className={classNames(
          !isLoading &&
            (tickLower === undefined ||
              tickUpper === undefined ||
              invalidPool ||
              invalidRange)
            ? 'opacity-40 pointer-events-none'
            : '',
          'flex flex-col gap-4',
        )}
      >
        <Web3Input.Currency
          id="zap-liquidity-token"
          type="INPUT"
          className="p-3 bg-white dark:bg-secondary rounded-xl border border-accent"
          chainId={chainId}
          value={inputAmount}
          onChange={setInputAmount}
          onSelect={setInputCurrency}
          currency={inputCurrency}
          disabled={depositADisabled && depositBDisabled}
          loading={tokensLoading || isLoading}
          allowNative={isEvmWNativeSupported(chainId)}
        />
        <Checker.StockTokenRegion token0={pool?.token0} token1={pool?.token1}>
          <Checker.StockTokenRegion token0={inputCurrency}>
            <Checker.Connect namespace="evm" fullWidth>
              <Checker.Network fullWidth chainId={chainId}>
                <Checker.Amounts
                  fullWidth
                  chainId={chainId}
                  amount={parsedInputAmount}
                >
                  <Checker.Guard
                    guardWhen={!checked && showPriceImpactWarning}
                    guardText="Price impact too high"
                    variant="destructive"
                    size="xl"
                    fullWidth
                  >
                    <Checker.Slippage
                      fullWidth
                      text="Zap With High Slippage"
                      slippageTolerance={slippageTolerance}
                    >
                      <Checker.ApproveERC20
                        id="approve-token"
                        className="whitespace-nowrap"
                        fullWidth
                        amount={parsedInputAmount}
                        contract={zapResponse?.tx.to}
                      >
                        <Checker.Success tag={APPROVE_TAG_ZAP_LEGACY}>
                          <Button
                            size="xl"
                            fullWidth
                            testId="zap-liquidity"
                            onClick={() =>
                              preparedTx && sendTransaction(preparedTx)
                            }
                            loading={isZapLoading || isWritePending}
                            disabled={!preparedTx}
                          >
                            {isZapError ? (
                              'No route found'
                            ) : isEstGasError ? (
                              'Shoot! Something went wrong :('
                            ) : isWritePending ? (
                              <Dots>Confirm Transaction</Dots>
                            ) : (
                              'Confirm Transaction'
                            )}
                          </Button>
                        </Checker.Success>
                      </Checker.ApproveERC20>
                    </Checker.Slippage>
                  </Checker.Guard>
                </Checker.Amounts>
              </Checker.Network>
            </Checker.Connect>
          </Checker.StockTokenRegion>
        </Checker.StockTokenRegion>
        {showSlippageWarning && <SlippageWarning className="mt-4" />}
        {showPriceImpactWarning && (
          <PriceImpactWarning
            className="mt-4"
            checked={checked}
            setChecked={setChecked}
          />
        )}
        <V3ZapInfoCard
          zapResponse={zapResponse}
          isZapError={isZapError}
          inputCurrencyAmount={parsedInputAmount}
          pool={pool || null}
        />
      </div>
    )
  },
)
