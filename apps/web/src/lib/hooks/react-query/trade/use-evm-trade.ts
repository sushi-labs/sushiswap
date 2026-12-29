import {
  SwapEventName,
  sendAnalyticsEvent,
  useTrace,
} from '@sushiswap/telemetry'
import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { EVM_UI_FEE_DECIMAL } from 'src/config'
import { API_BASE_URL } from 'src/lib/swap/api-base-url'
import {
  getEvmSwapFee,
  getFeeString,
  isAddressFeeWhitelisted,
} from 'src/lib/swap/fee'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { Amount, Fraction, Percent, Price, subtractSlippage, ZERO } from 'sushi'
import {
  addGasMargin,
  type EvmCurrency,
  EvmNative,
  isEvmWNativeSupported,
  isRedSnwapperChainId,
  isUIFeeCollectorChainId,
  UI_FEE_COLLECTOR_ADDRESS,
} from 'sushi/evm'
import { type Hex, stringify, zeroAddress } from 'viem'
import { usePrices } from '~evm/_common/ui/price-provider/price-provider/use-prices'
import { apiAdapter02To01 } from './api-adapter'
import { EVM_TRADE_GAS_MARGIN_PERCENT } from './evm-trade-gas-margin'
import {
  getMinOutputViolationError,
  MinOutputViolationError,
} from './min-output-violation'
import type { UseEvmTradeParams, UseEvmTradeQuerySelect } from './types'
import { tradeValidator02 } from './validator02'

export const useEvmTradeQuery = (
  {
    chainId,
    fromToken,
    toToken,
    amount,
    gasPrice = 50n,
    fee = EVM_UI_FEE_DECIMAL,
    slippagePercentage,
    recipient,
    source,
    onlyPools,
    enabled,
  }: UseEvmTradeParams,
  select: UseEvmTradeQuerySelect,
) => {
  const trace = useTrace()
  const address = useAccount('evm')

  return useQuery({
    queryKey: [
      'getTrade',
      {
        chainId,
        currencyA: fromToken,
        currencyB: toToken,
        amount,
        fee,
        slippagePercentage,
        gasPrice,
        address,
        recipient,
        source,
        onlyPools,
      },
    ],
    queryFn: async () => {
      if (!address) throw new Error('No address')
      if (!chainId) throw new Error('No chainId')

      const params = new URL(`${API_BASE_URL}/swap/v7/${chainId}`)
      params.searchParams.set('referrer', 'sushi')
      params.searchParams.set(
        'tokenIn',
        `${
          fromToken?.type === 'native'
            ? '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
            : fromToken?.wrap().address
        }`,
      )
      params.searchParams.set(
        'tokenOut',
        `${
          toToken?.type === 'native'
            ? '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
            : toToken?.wrap().address
        }`,
      )
      params.searchParams.set('amount', `${amount?.amount.toString()}`)
      params.searchParams.set('maxSlippage', `${+slippagePercentage / 100}`)
      params.searchParams.set('sender', `${address}`)
      recipient && params.searchParams.set('recipient', `${recipient}`)

      if (
        !isAddressFeeWhitelisted(address) ||
        (recipient && !isAddressFeeWhitelisted(recipient))
      ) {
        params.searchParams.set('fee', `${fee}`)
        if (fee > 0) {
          params.searchParams.set('feeBy', 'output')
          params.searchParams.set(
            'feeReceiver',
            isUIFeeCollectorChainId(chainId)
              ? UI_FEE_COLLECTOR_ADDRESS[chainId]
              : '0xFF64C2d5e23e9c48e8b42a23dc70055EEC9ea098',
          )
        }
      }

      if (source !== undefined) params.searchParams.set('source', `${source}`)
      if (process.env.NEXT_PUBLIC_APP_ENV === 'test')
        params.searchParams.set('simulate', 'false')
      else params.searchParams.set('simulate', 'true')
      if (onlyPools)
        onlyPools.forEach((pool) => {
          params.searchParams.append('onlyPools', pool)
        })

      const res = await fetch(params.toString())
      const json: unknown = await res.json()
      if (res.status === 422) {
        const error = getMinOutputViolationError(json)
        if (error) throw error
      }
      const resp2 = tradeValidator02.parse(json)

      const resp1 = apiAdapter02To01(
        resp2,
        fromToken as EvmCurrency,
        toToken as EvmCurrency,
        recipient,
      )

      sendAnalyticsEvent(SwapEventName.SWAP_QUOTE_RECEIVED, {
        route: stringify(resp1.route),
        ...trace,
      })

      return resp1
    },
    refetchOnWindowFocus: true,
    // Keep the suggestion visible until the user changes the quote parameters.
    refetchInterval: (query) =>
      query.state.error instanceof MinOutputViolationError ? false : 2500,
    gcTime: 0, // the length of time before inactive data gets removed from the cache
    retry: false, // dont retry on failure, immediately fallback
    select,
    enabled: Boolean(
      enabled &&
        address &&
        chainId &&
        fromToken &&
        toToken &&
        amount &&
        gasPrice,
    ),
    queryKeyHashFn: stringify,
  })
}

export const useEvmTrade = (variables: UseEvmTradeParams) => {
  const {
    chainId,
    fromToken,
    toToken,
    amount,
    slippagePercentage,
    // carbonOffset,
    gasPrice,
    tokenTax,
  } = variables
  const fee = getEvmSwapFee({ fromToken, toToken, fee: variables.fee })
  const { data: prices } = usePrices({
    chainId,
  })

  const [nativePrice, tokenOutPrice] = useMemo(() => {
    const result = [new Fraction(0), undefined]

    if (prices && chainId) {
      if (
        isEvmWNativeSupported(chainId) &&
        EvmNative.fromChainId(chainId).wrap().address !== zeroAddress
      ) {
        result[0] = prices.getFraction(
          EvmNative.fromChainId(chainId).wrap().address,
        )
      }

      if (toToken) {
        result[1] = prices.getFraction(toToken.wrap().address)
      }
    }

    return result
  }, [chainId, prices, toToken])

  const select: UseEvmTradeQuerySelect = useCallback(
    (data) => {
      if (
        chainId &&
        isRedSnwapperChainId(chainId) &&
        data &&
        amount &&
        data.route &&
        fromToken &&
        toToken
      ) {
        const amountIn = new Amount(fromToken, data.route.amountInBI)
        const amountOut = new Amount(
          toToken,
          new Fraction({ numerator: data.route.amountOutBI }).mul(
            tokenTax ? new Percent(1).sub(tokenTax) : 1,
          ).quotient,
        )
        const minAmountOut = data.args?.amountOutMin
          ? new Amount(toToken, data.args.amountOutMin)
          : subtractSlippage(
              subtractSlippage(
                new Amount(toToken, data.route.amountOutBI),
                fee,
              ),
              Number(slippagePercentage) / 100,
            )

        const gasSpent = gasPrice
          ? new Amount(
              EvmNative.fromChainId(chainId),
              gasPrice *
                addGasMargin(
                  BigInt(Math.floor(data.route.gasSpent)),
                  EVM_TRADE_GAS_MARGIN_PERCENT,
                ),
            )
          : undefined

        return {
          swapPrice: amountOut.gt(ZERO)
            ? new Price({
                baseAmount: amount,
                quoteAmount: amountOut,
              })
            : undefined,
          priceImpact: data.route.priceImpact
            ? new Percent({
                numerator: Math.round(data.route.priceImpact * 10000),
                denominator: 10000,
              })
            : new Percent(0),
          amountIn,
          amountOut,
          minAmountOut,
          gasSpent: gasSpent?.toSignificant(4),
          gasSpentUsd:
            nativePrice && gasSpent
              ? gasSpent.mul(nativePrice.asFraction).toSignificant(4)
              : undefined,
          fee: getFeeString({
            fromToken,
            toToken,
            tokenOutPrice,
            minAmountOut,
            fee,
          }),
          route: data.route,
          status: data.route.status,
          tx: data?.tx
            ? {
                from: data.tx.from,
                to: data.tx.to,
                data: data.tx.data as Hex,
                value: data.tx.value,
                gas: data.tx.gas,
                gasPrice: data.tx.gasPrice,
              }
            : undefined,
          tokenTax,
          routingSource: 'SushiSwap API',
        }
      }

      return {
        swapPrice: undefined,
        priceImpact: undefined,
        amountIn: undefined,
        amountOut: undefined,
        minAmountOut: undefined,
        gasSpent: undefined,
        gasSpentUsd: undefined,
        fee: undefined,
        route: undefined,
        status: undefined,
        tx: undefined,
        tokenTax: undefined,
        routingSource: undefined,
      }
    },
    [
      // carbonOffset,
      amount,
      chainId,
      fromToken,
      fee,
      nativePrice,
      tokenOutPrice,
      slippagePercentage,
      toToken,
      gasPrice,
      tokenTax,
    ],
  )

  return useEvmTradeQuery({ ...variables, fee }, select)
}
