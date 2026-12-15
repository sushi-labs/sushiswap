'use client'

import type { ReactNode } from 'react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react'
import { isLifiXSwapSupportedChainId } from 'src/config'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import {
  NoCrossChainRouteError,
  type RouteAvailability,
} from 'src/lib/swap/cross-chain/route-availability'
import { isNearIntentsChainId } from 'src/lib/swap/near-intents'
import { getCurrencyParam } from 'src/lib/swap/near-intents/tokens'
import type {
  NearIntentsCurrencyEntry,
  NearIntentsDepositAddress,
  NearIntentsSupportedChainId,
} from 'src/lib/swap/near-intents/types'
import { Amount } from 'sushi'
import { EvmChainId } from 'sushi/evm'
import { StellarChainId } from 'sushi/stellar'
import type {
  NearIntentsQuoteResponse,
  NearIntentsStatusResponse,
} from '~evm/api/cross-chain/near-intents/schemas'
import { useStellarSwapToken } from '~stellar/_common/lib/hooks/swap/use-stellar-swap-token'
import { useRefetchBalances } from '../../../../../_common/ui/balance-provider/use-refetch-balances'
import {
  useXSwapForm,
  type XSwapFormMutators,
  type XSwapFormStateValues,
} from '../xswap-form-provider'
import { useNearIntentsActiveExecution } from './hooks/use-near-intents-active-execution'
import { useNearIntentsCurrencyCatalog } from './hooks/use-near-intents-currency-catalog'
import { useNearIntentsQuote } from './hooks/use-near-intents-quote'
import { useNearIntentsStatus } from './hooks/use-near-intents-status'
import { useNearIntentsTokens } from './hooks/use-near-intents-tokens'

interface NearIntentsXSwapState
  extends Omit<
    XSwapFormStateValues<
      NearIntentsSupportedChainId,
      NearIntentsSupportedChainId
    >,
    'chainId1' | 'token0Param' | 'token1Param'
  > {
  chainId1: NearIntentsSupportedChainId
  token0: CurrencyFor<NearIntentsSupportedChainId> | undefined
  token1: CurrencyFor<NearIntentsSupportedChainId> | undefined
  swapAmount: Amount<CurrencyFor<NearIntentsSupportedChainId>> | undefined
  sourceTxHash: string | undefined
  depositAddress: NearIntentsDepositAddress | undefined
  depositMemo: string | undefined
}

interface NearIntentsXSwapContextValue {
  state: NearIntentsXSwapState
  mutate: Omit<
    XSwapFormMutators<NearIntentsSupportedChainId, NearIntentsSupportedChainId>,
    'setToken0Param' | 'setToken1Param' | 'setTokenParams'
  > & {
    clearActiveExecution(): void
    setActiveExecution(payload: {
      depositAddress: NearIntentsDepositAddress
      depositMemo?: string
      txHash: string
    }): void
    setToken0(currency: CurrencyFor<NearIntentsSupportedChainId>): void
    setToken1(currency: CurrencyFor<NearIntentsSupportedChainId>): void
  }
  currencyEntries: NearIntentsCurrencyEntry[]
  currenciesByChain: Partial<
    Record<
      NearIntentsSupportedChainId,
      Record<string, CurrencyFor<NearIntentsSupportedChainId>>
    >
  >
  isLoadingTokens: boolean
  routeAvailability: RouteAvailability
  previewQuote: {
    data: NearIntentsQuoteResponse | undefined
    executionDuration: string | undefined
    isLoading: boolean
    isFetching: boolean
    error: unknown
  }
  executionStatus: {
    data: NearIntentsStatusResponse | undefined
    isLoading: boolean
    isFetching: boolean
    error: unknown
  }
}

const NearIntentsXSwapContext = createContext<
  NearIntentsXSwapContextValue | undefined
>(undefined)

export interface NearIntentsXSwapProviderProps {
  children: ReactNode
  enabled?: boolean
}

function getOppositeDefaultChainId(
  sourceChainId: NearIntentsSupportedChainId,
): NearIntentsSupportedChainId {
  if (
    sourceChainId === StellarChainId.STELLAR ||
    sourceChainId === EvmChainId.ARBITRUM
  ) {
    return EvmChainId.ETHEREUM
  }

  return EvmChainId.ARBITRUM
}

export function NearIntentsXSwapProvider({
  children,
  enabled = true,
}: NearIntentsXSwapProviderProps): ReactNode {
  const form = useXSwapForm<
    NearIntentsSupportedChainId,
    NearIntentsSupportedChainId
  >()

  const [slippagePercent] = useSlippageTolerance()
  const { refetchChain: refetchBalances } = useRefetchBalances()
  const refreshedDestinationExecutionRef = useRef<string | undefined>(undefined)
  const {
    data: tokensResponse,
    isLoading: isLoadingTokens,
    error: tokensError,
  } = useNearIntentsTokens()
  const {
    currencyEntries,
    currenciesByChain,
    getCurrencyEntry,
    getDefaultTokenParams,
  } = useNearIntentsCurrencyCatalog(tokensResponse?.tokens)

  const { token0Param, token1Param, swapAmountString } = form
  const chainId0 = isNearIntentsChainId(form.chainId0)
    ? form.chainId0
    : EvmChainId.ETHEREUM

  const chainId1: NearIntentsSupportedChainId =
    form.chainId1 && isNearIntentsChainId(form.chainId1)
      ? form.chainId1
      : getOppositeDefaultChainId(chainId0)
  const isNearIntentsPair =
    isNearIntentsChainId(form.chainId0) &&
    (!form.chainId1 || isNearIntentsChainId(form.chainId1))
  // LI.FI owns defaults for its pairs; fallback providers must not rewrite them.
  const fillsDefaults =
    isNearIntentsPair &&
    !(
      isLifiXSwapSupportedChainId(form.chainId0) &&
      (!form.chainId1 || isLifiXSwapSupportedChainId(form.chainId1))
    )

  const token0Entry = getCurrencyEntry(chainId0, token0Param)
  const token1Entry = getCurrencyEntry(chainId1, token1Param)

  // A selected Stellar token can be absent from both routing catalogs.
  // Resolve its metadata for the form, but only use catalog IDs for quotes.
  const stellarToken0 = useStellarSwapToken(
    chainId0 === StellarChainId.STELLAR && !token0Entry
      ? token0Param
      : undefined,
  )
  const stellarToken1 = useStellarSwapToken(
    chainId1 === StellarChainId.STELLAR && !token1Entry
      ? token1Param
      : undefined,
  )
  const token0 = token0Entry?.currency ?? stellarToken0
  const token1 = token1Entry?.currency ?? stellarToken1
  const token0NearAssetId = token0Entry?.assetId
  const token1NearAssetId = token1Entry?.assetId

  const swapAmount = useMemo(
    () => (token0 ? Amount.tryFromHuman(token0, swapAmountString) : undefined),
    [swapAmountString, token0],
  )

  const {
    clearActiveExecution,
    depositAddress,
    depositMemo,
    setActiveExecution,
    sourceTxHash,
  } = useNearIntentsActiveExecution()

  // Persist the synchronously-resolved default chainId1 back to the URL.
  useEffect(() => {
    if (!fillsDefaults) return

    if (!form.chainId1 || !isNearIntentsChainId(form.chainId1)) {
      form.setChainId1(getOppositeDefaultChainId(chainId0))
    }
  }, [form.chainId1, form.setChainId1, chainId0, fillsDefaults])

  // Fill default tokens from the catalog once it loads.
  useEffect(() => {
    if (!fillsDefaults) return
    if (currencyEntries.length === 0) return
    if (!form.chainId1 || !isNearIntentsChainId(form.chainId1)) return
    if (token0Param && token1Param) return

    const defaults = getDefaultTokenParams(chainId0, chainId1)
    form.setTokenParams(
      token0Param ?? defaults.token0Param ?? null,
      token1Param ?? defaults.token1Param ?? null,
    )
  }, [
    currencyEntries,
    chainId0,
    chainId1,
    form.chainId1,
    token0Param,
    token1Param,
    form.setTokenParams,
    getDefaultTokenParams,
    fillsDefaults,
  ])

  // Any change to the swap inputs invalidates an in-flight deposit.
  // biome-ignore lint/correctness/useExhaustiveDependencies: input changes should clear execution state even though the callback does not read them.
  useEffect(() => {
    clearActiveExecution()
  }, [
    chainId1,
    token0Param,
    token1Param,
    swapAmountString,
    clearActiveExecution,
  ])

  const setToken0 = useCallback(
    (currency: CurrencyFor<NearIntentsSupportedChainId>) => {
      form.setToken0Param(getCurrencyParam(currency))
    },
    [form.setToken0Param],
  )
  const setToken1 = useCallback(
    (currency: CurrencyFor<NearIntentsSupportedChainId>) => {
      form.setToken1Param(getCurrencyParam(currency))
    },
    [form.setToken1Param],
  )

  const slippageBps = useMemo(
    () => Math.round(slippagePercent.toNumber() * 10_000),
    [slippagePercent],
  )
  const previewQuoteQuery = useNearIntentsQuote({
    fromChainId: chainId0,
    toChainId: chainId1,
    originAsset: token0NearAssetId,
    destinationAsset: token1NearAssetId,
    amount: swapAmount,
    slippageBps,
    enabled: enabled && isNearIntentsPair,
  })

  let routeAvailability: RouteAvailability
  if (!isNearIntentsPair) {
    routeAvailability = 'unsupported'
  } else if (tokensError) {
    routeAvailability = 'error'
  } else if (isLoadingTokens) {
    routeAvailability = 'loading'
  } else if (!token0Param || !token1Param) {
    routeAvailability = 'idle'
  } else if (!token0NearAssetId || !token1NearAssetId) {
    routeAvailability = 'unsupported'
  } else if (!swapAmount?.gt(0n)) {
    routeAvailability = 'idle'
  } else if (previewQuoteQuery.error instanceof NoCrossChainRouteError) {
    routeAvailability = 'empty'
  } else if (previewQuoteQuery.isError) {
    routeAvailability = 'error'
  } else if (previewQuoteQuery.isSuccess) {
    routeAvailability =
      BigInt(previewQuoteQuery.data.quote.amountOut) > 0n
        ? 'available'
        : 'empty'
  } else {
    routeAvailability = 'loading'
  }

  const executionDuration = useMemo(() => {
    const executionDurationSeconds = previewQuoteQuery.data?.quote.timeEstimate
    if (!executionDurationSeconds) return undefined

    const executionDurationMinutes = Math.floor(executionDurationSeconds / 60)

    return executionDurationSeconds < 60
      ? `${executionDurationSeconds} seconds`
      : `${executionDurationMinutes} minutes`
  }, [previewQuoteQuery.data?.quote.timeEstimate])

  const executionStatusQuery = useNearIntentsStatus({
    depositAddress,
    depositMemo,
  })

  useEffect(() => {
    if (executionStatusQuery.data?.status !== 'SUCCESS') return
    if (!sourceTxHash) return
    if (refreshedDestinationExecutionRef.current === sourceTxHash) return

    refreshedDestinationExecutionRef.current = sourceTxHash

    refetchBalances(chainId1)
  }, [
    chainId1,
    executionStatusQuery.data?.status,
    refetchBalances,
    sourceTxHash,
  ])

  const value: NearIntentsXSwapContextValue = useMemo(
    () => ({
      state: {
        chainId0,
        chainId1,
        tradeId: form.tradeId,
        token0,
        token1,
        swapAmountString,
        swapAmount,
        sourceTxHash,
        depositAddress,
        depositMemo,
      },
      mutate: {
        setChainId0: form.setChainId0,
        setChainId1: form.setChainId1,
        setToken0,
        setToken1,
        setSwapAmount: form.setSwapAmount,
        setTradeId: form.setTradeId,
        switchTokens: form.switchTokens,
        clearActiveExecution,
        setActiveExecution,
      },
      currencyEntries,
      currenciesByChain,
      isLoadingTokens,
      routeAvailability,
      previewQuote: {
        data: previewQuoteQuery.data,
        executionDuration,
        isLoading: previewQuoteQuery.isLoading,
        isFetching: previewQuoteQuery.isFetching,
        error: previewQuoteQuery.error,
      },
      executionStatus: {
        data: executionStatusQuery.data,
        isLoading: executionStatusQuery.isLoading,
        isFetching: executionStatusQuery.isFetching,
        error: executionStatusQuery.error,
      },
    }),
    [
      chainId0,
      chainId1,
      token0,
      token1,
      swapAmount,
      swapAmountString,
      sourceTxHash,
      depositAddress,
      depositMemo,
      form.tradeId,
      form.setTradeId,
      form.setChainId0,
      form.setChainId1,
      form.setSwapAmount,
      form.switchTokens,
      clearActiveExecution,
      setActiveExecution,
      setToken0,
      setToken1,
      currencyEntries,
      currenciesByChain,
      executionDuration,
      isLoadingTokens,
      routeAvailability,
      previewQuoteQuery,
      executionStatusQuery,
    ],
  )

  return (
    <NearIntentsXSwapContext.Provider value={value}>
      {children}
    </NearIntentsXSwapContext.Provider>
  )
}

export function useNearIntentsXSwap(): NearIntentsXSwapContextValue {
  const context = useContext(NearIntentsXSwapContext)

  if (!context) {
    throw new Error(
      'useNearIntentsXSwap can only be used inside NearIntentsXSwapContext Provider',
    )
  }

  return context
}
