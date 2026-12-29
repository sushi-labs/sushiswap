'use client'

import { SlippageToleranceStorageKey } from '@sushiswap/hooks'
import { createToast } from '@sushiswap/notifications'
import { sendAnalyticsEvent, ZapEventName } from '@sushiswap/telemetry'
import {
  Button,
  Dots,
  FormError,
  FormSection,
  Loader,
  MultiStepForm,
} from '@sushiswap/ui'
import { notFound, useRouter } from 'next/navigation'
import {
  type Dispatch,
  type FC,
  type ReactNode,
  type SetStateAction,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { PriceImpactWarning } from 'src/app/(networks)/_ui/price-impact-warning'
import { SlippageWarning } from 'src/app/(networks)/_ui/slippage-warning'
import { DISABLED_CHAIN_IDS, isZapSupportedChainId } from 'src/config'
import {
  LiquidityDepositDivider,
  LiquidityDepositInput,
} from 'src/lib/components/liquidity-deposit-input'
import { SelectTokensWidget } from 'src/lib/components/select-tokens-widget'
import {
  APPROVE_TAG_ADD_LEGACY,
  APPROVE_TAG_ZAP_LEGACY,
  NativeAddress,
} from 'src/lib/constants'
import { isSushiSwapV2Pool } from 'src/lib/functions'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import { useV2Zap } from 'src/lib/hooks/use-v2-zap'
import { warningSeverity } from 'src/lib/swap/warning-severity'
import { SushiSwapV2PoolState } from 'src/lib/wagmi/hooks/pools/hooks/use-sushi-swap-v2-pools'
import {
  Checker,
  SLIPPAGE_WARNING_THRESHOLD,
} from 'src/lib/wagmi/systems/checker'
import {
  CheckerProvider,
  useApproved,
} from 'src/lib/wagmi/systems/checker/provider'
import { PoolFinder } from 'src/lib/wagmi/systems/pool-finder/pool-finder'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import { Amount, Percent, ZERO } from 'sushi'
import {
  defaultCurrency,
  defaultQuoteCurrency,
  EvmChainId,
  type EvmCurrency,
  getEvmChainById,
  isEvmTestnetChainId,
  isEvmWNativeSupported,
  isSushiSwapV2ChainId,
  SUSHISWAP_V2_ROUTER_ADDRESS,
  SUSHISWAP_V2_SUPPORTED_CHAIN_IDS,
  type SushiSwapV2ChainId,
  type SushiSwapV2Pool,
  USDC,
} from 'sushi/evm'
import type { SendTransactionReturnType } from 'viem'
import { useEstimateGas, usePublicClient, useSendTransaction } from 'wagmi'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'
import { PoolFormSession } from '../../_ui/pool-form-session'
import { PoolSetupSummary } from '../../_ui/pool-setup-summary'
import { SelectNetworkWidget } from '../../_ui/select-network-widget'
import { SelectPositionType } from '../../_ui/select-position-type'
import { ToggleZapCard } from '../../_ui/toggle-zap-card'
import { AddSectionReviewModalLegacy } from '../_common/ui/add-section-review-modal-legacy'
import { V2ZapInfoCard } from '../_common/ui/v2-zap-info-card'
import { AddSectionPoolShareCardV2 } from './_common/ui/add-section-pool-share-card-v2'

export default function Page(props: { params: Promise<{ chainId: string }> }) {
  const params = use(props.params)
  const chainId = +params.chainId as EvmChainId
  if (!isSushiSwapV2ChainId(chainId)) {
    return notFound()
  }

  return (
    <PoolFormSession>
      <V2PoolPage chainId={chainId} />
    </PoolFormSession>
  )
}

function V2PoolPage({ chainId }: { chainId: SushiSwapV2ChainId }) {
  const [token0, setToken0] = useState<EvmCurrency | undefined>(
    defaultCurrency[chainId as keyof typeof defaultCurrency],
  )
  const [token1, setToken1] = useState<EvmCurrency | undefined>(
    defaultQuoteCurrency[chainId as keyof typeof defaultQuoteCurrency],
  )

  useEffect(() => {
    if (chainId === EvmChainId.ARC) {
      setToken0(USDC[chainId])
    } else {
      setToken0(defaultCurrency[chainId as keyof typeof defaultCurrency])
    }
    setToken1(
      defaultQuoteCurrency[chainId as keyof typeof defaultQuoteCurrency],
    )
  }, [chainId])

  const [{ input0, input1 }, setTypedAmounts] = useState<{
    input0: string
    input1: string
  }>({ input0: '', input1: '' })

  const [independendField, setIndependendField] = useState(0)

  const _setToken0 = useCallback(
    (token: EvmCurrency | undefined) => {
      if (token?.id === token1?.id) return
      setIndependendField(1)
      setTypedAmounts((prev) => ({ ...prev, input0: '' }))
      setToken0(token)
    },
    [token1],
  )

  const _setToken1 = useCallback(
    (token: EvmCurrency | undefined) => {
      if (token?.id === token0?.id) return
      setIndependendField(0)
      setTypedAmounts((prev) => ({ ...prev, input1: '' }))
      setToken1(token)
    },
    [token0],
  )
  return (
    <PoolFinder
      components={
        <PoolFinder.Components>
          <PoolFinder.SushiSwapV2Pool
            chainId={chainId}
            token0={token0}
            token1={token1}
            enabled={isSushiSwapV2ChainId(chainId)}
          />
        </PoolFinder.Components>
      }
    >
      {({ pool: [poolState, pool] }) => (
        <PoolForm
          chainId={chainId}
          pool={pool}
          poolState={poolState}
          token0={token0}
          token1={token1}
          setToken0={_setToken0}
          setToken1={_setToken1}
          input0={input0}
          input1={input1}
          setTypedAmounts={setTypedAmounts}
          independendField={independendField}
          setIndependendField={setIndependendField}
        />
      )}
    </PoolFinder>
  )
}

interface PoolFormProps {
  chainId: SushiSwapV2ChainId
  pool: SushiSwapV2Pool | null
  poolState: SushiSwapV2PoolState
  token0: EvmCurrency | undefined
  token1: EvmCurrency | undefined
  setToken0(token: EvmCurrency | undefined): void
  setToken1(token: EvmCurrency | undefined): void
  input0: string
  input1: string
  setTypedAmounts: Dispatch<SetStateAction<{ input0: string; input1: string }>>
  independendField: number
  setIndependendField: Dispatch<SetStateAction<number>>
}

function PoolForm({
  chainId,
  pool,
  poolState,
  token0,
  token1,
  setToken0,
  setToken1,
  input0,
  input1,
  setTypedAmounts,
  independendField,
  setIndependendField,
}: PoolFormProps) {
  const router = useRouter()
  const [isZapModeEnabled, setIsZapModeEnabled] = useState(false)

  const networks = useMemo(
    () =>
      SUSHISWAP_V2_SUPPORTED_CHAIN_IDS.filter(
        (chainId) =>
          !isEvmTestnetChainId(chainId) &&
          !DISABLED_CHAIN_IDS.includes(
            chainId as (typeof DISABLED_CHAIN_IDS)[number],
          ),
      ),
    [],
  )

  const title =
    !token0 || !token1 ? (
      'Select Tokens'
    ) : poolState === SushiSwapV2PoolState.LOADING ? (
      <div className="h-[20px] flex items-center justify-center">
        <Loader width={14} />
      </div>
    ) : poolState === SushiSwapV2PoolState.EXISTS ? (
      'Add Liquidity'
    ) : (
      'Create Pool'
    )

  const isZapAvailable =
    isZapSupportedChainId(chainId) && poolState === SushiSwapV2PoolState.EXISTS
  const isPairInvalid = poolState === SushiSwapV2PoolState.INVALID

  return (
    <MultiStepForm
      progressLabel="Position setup progress"
      steps={[
        {
          id: 'pool',
          label: 'Select token pair',
          canContinue: Boolean(token0 && token1 && !isPairInvalid),
          editLabel: 'Edit pool setup',
          summary: (
            <PoolSetupSummary
              version="V2"
              chainId={chainId}
              token0={token0}
              token1={token1}
            />
          ),
          content: (
            <>
              <div className="grid gap-x-6 py-3 sm:grid-cols-2">
                <SelectPositionType chainId={chainId} positionType="v2" />
                <SelectNetworkWidget
                  networks={networks}
                  selectedNetwork={chainId}
                  onSelect={(chainId) => {
                    if (!isSushiSwapV2ChainId(chainId)) return
                    router.push(`/${getEvmChainById(chainId).key}/pool/v2/add`)
                  }}
                />
              </div>
              <div className="py-3">
                <SelectTokensWidget
                  chainId={chainId}
                  token0={token0}
                  token1={token1}
                  setToken0={setToken0}
                  setToken1={setToken1}
                  includeNative={isEvmWNativeSupported(chainId)}
                >
                  {token0 && token1 && isPairInvalid && (
                    <FormError>
                      Choose another token. This pair can’t form a V2 pool.
                    </FormError>
                  )}
                </SelectTokensWidget>
              </div>
            </>
          ),
        },
        {
          id: 'deposit',
          label: 'Deposit tokens',
          content: (
            <div className="py-3">
              <FormSection
                title="Deposit"
                description="Enter the amounts you want to add to the pool."
              >
                {isZapAvailable ? (
                  <ToggleZapCard
                    checked={isZapModeEnabled}
                    onCheckedChange={setIsZapModeEnabled}
                  />
                ) : null}
                {isZapAvailable && isZapModeEnabled ? (
                  <ZapWidget
                    chainId={chainId}
                    pool={pool}
                    poolState={poolState}
                    title={title}
                  />
                ) : (
                  <AddLiquidityWidget
                    chainId={chainId}
                    pool={pool}
                    poolState={poolState}
                    title={title}
                    token0={token0}
                    token1={token1}
                    setToken0={setToken0}
                    setToken1={setToken1}
                    input0={input0}
                    input1={input1}
                    setTypedAmounts={setTypedAmounts}
                    independendField={independendField}
                    setIndependendField={setIndependendField}
                  />
                )}
              </FormSection>
            </div>
          ),
        },
      ]}
    />
  )
}

interface ZapWidgetProps {
  chainId: EvmChainId
  pool: SushiSwapV2Pool | null
  poolState: SushiSwapV2PoolState
  title: ReactNode
}

const ZapWidget: FC<ZapWidgetProps> = (props) => {
  return (
    <CheckerProvider>
      <_ZapWidget {...props} />
    </CheckerProvider>
  )
}

const _ZapWidget: FC<ZapWidgetProps> = ({
  chainId,
  pool,
  poolState,
  title,
}) => {
  const client = usePublicClient()

  const { address, chain } = useConnection()

  const [slippageTolerance] = useSlippageTolerance(
    SlippageToleranceStorageKey.AddLiquidity,
  )

  const [inputAmount, setInputAmount] = useState('')
  const [inputCurrency, _setInputCurrency] = useState<EvmCurrency>(
    defaultCurrency[chainId as keyof typeof defaultCurrency],
  )
  const setInputCurrency = useCallback((currency: EvmCurrency) => {
    _setInputCurrency(currency)
    setInputAmount('')
  }, [])

  const parsedInputAmount = useMemo(
    () =>
      Amount.tryFromHuman(inputCurrency, inputAmount) ||
      new Amount(inputCurrency, 0),
    [inputAmount, inputCurrency],
  )

  const {
    data: zapResponse,
    isLoading: isZapLoading,
    isError: isZapError,
    error: zapError,
  } = useV2Zap({
    chainId,
    fromAddress: address,
    tokenIn:
      inputCurrency.type === 'native' ? NativeAddress : inputCurrency.address,
    amountIn: parsedInputAmount.amount.toString(),
    tokenOut: pool?.liquidityToken.address,
    slippage: slippageTolerance,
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
          pending: `Zapping into the ${pool.token0.symbol}/${pool.token1.symbol} pair`,
          completed: `Successfully zapped into the ${pool.token0.symbol}/${pool.token1.symbol} pair`,
          failed: `Something went wrong when zapping into the ${pool.token0.symbol}/${pool.token1.symbol} pair`,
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
    <>
      <LiquidityDepositInput
        id="zap-liquidity-token"
        chainId={chainId}
        value={inputAmount}
        onChange={setInputAmount}
        onSelect={setInputCurrency}
        currency={inputCurrency}
        disabled={
          poolState === SushiSwapV2PoolState.LOADING ||
          poolState === SushiSwapV2PoolState.INVALID
        }
        loading={poolState === SushiSwapV2PoolState.LOADING}
        allowNative={isEvmWNativeSupported(chainId)}
      />
      <Checker.StockTokenRegion token0={pool?.token0} token1={pool?.token1}>
        <Checker.StockTokenRegion token0={inputCurrency}>
          <Checker.Connect fullWidth>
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
                            title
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
      <V2ZapInfoCard
        zapResponse={zapResponse}
        isZapError={isZapError}
        inputCurrencyAmount={parsedInputAmount}
        pool={pool}
      />
    </>
  )
}

interface AddLiquidityWidgetProps {
  chainId: EvmChainId
  pool: SushiSwapV2Pool | null
  poolState: SushiSwapV2PoolState
  title: ReactNode
  token0: EvmCurrency | undefined
  token1: EvmCurrency | undefined
  setToken0: (token: EvmCurrency | undefined) => void
  setToken1: (token: EvmCurrency | undefined) => void
  input0: string
  input1: string
  setTypedAmounts: Dispatch<SetStateAction<{ input0: string; input1: string }>>
  independendField: number
  setIndependendField: Dispatch<SetStateAction<number>>
}

const AddLiquidityWidget: FC<AddLiquidityWidgetProps> = ({
  chainId,
  pool,
  poolState,
  title,
  token0,
  token1,
  setToken0,
  setToken1,
  input0,
  input1,
  setTypedAmounts,
  independendField,
  setIndependendField,
}) => {
  const [slippagePercent] = useSlippageTolerance(
    SlippageToleranceStorageKey.AddLiquidity,
  )
  const [parsedInput0, parsedInput1] = useMemo(() => {
    if (!token0 || !token1) return [undefined, undefined]

    return [
      Amount.tryFromHuman(token0, input0) || new Amount(token0, 0),
      Amount.tryFromHuman(token1, input1) || new Amount(token1, 0),
    ]
  }, [input0, input1, token0, token1])

  const noLiquidity = useMemo(() => {
    return pool?.reserve0.eq(ZERO) && pool.reserve1.eq(ZERO)
  }, [pool])

  const onChangeToken0TypedAmount = useCallback(
    (value: string) => {
      setIndependendField(0)
      if (poolState === SushiSwapV2PoolState.NOT_EXISTS || noLiquidity) {
        setTypedAmounts((prev) => ({
          ...prev,
          input0: value,
        }))
      } else if (token0 && pool) {
        setTypedAmounts({
          input0: value,
          input1: '',
        })
      }
    },
    [
      noLiquidity,
      pool,
      poolState,
      token0,
      setIndependendField,
      setTypedAmounts,
    ],
  )

  const onChangeToken1TypedAmount = useCallback(
    (value: string) => {
      setIndependendField(1)
      if (poolState === SushiSwapV2PoolState.NOT_EXISTS || noLiquidity) {
        setTypedAmounts((prev) => ({
          ...prev,
          input1: value,
        }))
      } else if (token1 && pool) {
        setTypedAmounts({
          input0: '',
          input1: value,
        })
      }
    },
    [
      noLiquidity,
      pool,
      poolState,
      token1,
      setIndependendField,
      setTypedAmounts,
    ],
  )

  useEffect(() => {
    // Includes !!pool
    if (pool?.reserve0.gt(0n) && pool.reserve1.gt(0n) && token0 && token1) {
      if (independendField === 0) {
        const parsedAmount = Amount.tryFromHuman(token0, input0)
        if (parsedAmount) {
          setTypedAmounts({
            input0,
            input1: parsedAmount
              ? pool
                  .priceOf(token0.wrap())
                  .getQuote(parsedAmount.wrap())
                  .toString()
              : '',
          })
        }
      }

      if (independendField === 1) {
        const parsedAmount = Amount.tryFromHuman(token1, input1)
        if (parsedAmount) {
          setTypedAmounts({
            input0: parsedAmount
              ? pool
                  .priceOf(token1.wrap())
                  .getQuote(parsedAmount.wrap())
                  .toString()
              : '',
            input1,
          })
        }
      }
    }
  }, [independendField, pool, input0, input1, token0, token1, setTypedAmounts])

  return (
    <>
      <div className="flex flex-col gap-4">
        <LiquidityDepositInput
          id="add-liquidity-token0"
          chainId={chainId}
          value={input0}
          onChange={onChangeToken0TypedAmount}
          onSelect={setToken0}
          currency={token0}
          disabled={
            !token0 ||
            poolState === SushiSwapV2PoolState.LOADING ||
            poolState === SushiSwapV2PoolState.INVALID
          }
          loading={poolState === SushiSwapV2PoolState.LOADING}
          allowNative={isEvmWNativeSupported(chainId)}
        />
        <LiquidityDepositDivider />
        <LiquidityDepositInput
          id="add-liquidity-token1"
          chainId={chainId}
          value={input1}
          onChange={onChangeToken1TypedAmount}
          onSelect={setToken1}
          currency={token1}
          disabled={
            !token1 ||
            poolState === SushiSwapV2PoolState.LOADING ||
            poolState === SushiSwapV2PoolState.INVALID
          }
          loading={poolState === SushiSwapV2PoolState.LOADING}
          allowNative={isEvmWNativeSupported(chainId)}
        />
        <AddSectionPoolShareCardV2
          pool={pool}
          poolState={poolState}
          input0={parsedInput0}
          input1={parsedInput1}
        />
        <CheckerProvider>
          <Checker.StockTokenRegion token0={token0} token1={token1}>
            <Checker.Connect fullWidth>
              <Checker.Network fullWidth chainId={chainId}>
                <Checker.Amounts
                  fullWidth
                  chainId={chainId}
                  amounts={useMemo(
                    () => [parsedInput0, parsedInput1],
                    [parsedInput0, parsedInput1],
                  )}
                >
                  <Checker.Slippage
                    fullWidth
                    slippageTolerance={slippagePercent}
                    text="Continue With High Slippage"
                  >
                    {(!pool || isSushiSwapV2Pool(pool)) &&
                      isSushiSwapV2ChainId(chainId) && (
                        <Checker.ApproveERC20
                          id="approve-token-0"
                          className="whitespace-nowrap"
                          fullWidth
                          amount={parsedInput0}
                          contract={SUSHISWAP_V2_ROUTER_ADDRESS[chainId]}
                        >
                          <Checker.ApproveERC20
                            id="approve-token-1"
                            className="whitespace-nowrap"
                            fullWidth
                            amount={parsedInput1}
                            contract={SUSHISWAP_V2_ROUTER_ADDRESS[chainId]}
                          >
                            <Checker.Success tag={APPROVE_TAG_ADD_LEGACY}>
                              <AddSectionReviewModalLegacy
                                poolAddress={pool?.liquidityToken.address}
                                poolState={poolState as SushiSwapV2PoolState}
                                chainId={chainId}
                                token0={token0}
                                token1={token1}
                                input0={parsedInput0}
                                input1={parsedInput1}
                                onSuccess={() => {
                                  setTypedAmounts({ input0: '', input1: '' })
                                }}
                              >
                                <Button
                                  size="xl"
                                  fullWidth
                                  testId="add-liquidity"
                                >
                                  {title}
                                </Button>
                              </AddSectionReviewModalLegacy>
                            </Checker.Success>
                          </Checker.ApproveERC20>
                        </Checker.ApproveERC20>
                      )}
                  </Checker.Slippage>
                </Checker.Amounts>
              </Checker.Network>
            </Checker.Connect>
          </Checker.StockTokenRegion>
        </CheckerProvider>
      </div>
    </>
  )
}
