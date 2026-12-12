import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { EVM_UI_FEE_DECIMAL } from 'src/config'
import { API_BASE_URL } from 'src/lib/swap/api-base-url'
import { getEvmSwapFee, getFeeString } from 'src/lib/swap/fee'
import { Amount, Fraction, Percent, Price, subtractSlippage, ZERO } from 'sushi'
import {
  type EvmAddress,
  type EvmCurrency,
  type EvmID,
  EvmNative,
  isEvmWNativeSupported,
  isRedSnwapperChainId,
} from 'sushi/evm'
import { stringify, zeroAddress } from 'viem'
import { usePrices } from '~evm/_common/ui/price-provider/price-provider/use-prices'
import { apiAdapter02To01, getSwapApiTokenAddress } from './api-adapter'
import { getEvmTradeGasCost } from './evm-trade-gas-margin'
import type { UseEvmTradeParams, UseEvmTradeQuerySelect } from './types'
import { tradeValidator02 } from './validator02'

const excludePoolsByToken: Partial<Record<EvmID<true>, EvmAddress[]>> = {
  '1:0x9ea3b5b4ec044b70375236a281986106457b20ef': [
    '0x7d7e813082ef6c143277c71786e5be626ec77b20',
  ],
}

function applyPoolExclusion(
  fromToken: EvmCurrency,
  toToken: EvmCurrency,
  searchParams: URLSearchParams,
) {
  if (excludePoolsByToken[fromToken.id] || excludePoolsByToken[toToken.id]) {
    const excludePools = [
      ...(excludePoolsByToken[fromToken.id] || []),
      ...(excludePoolsByToken[toToken.id] || []),
    ]

    searchParams.set('excludePools', excludePools.join(','))
  }
}

export const useEvmTradeQuoteQuery = (
  params: UseEvmTradeParams | undefined,
  select: UseEvmTradeQuerySelect,
) => {
  const {
    chainId,
    fromToken,
    toToken,
    amount,
    gasPrice = 50n,
    fee = EVM_UI_FEE_DECIMAL,
    slippagePercentage,
    source,
    onlyPools,
    recipient,
    enabled,
  } = params || {}

  return useQuery({
    queryKey: [
      'getTradeQuote',
      {
        chainId,
        currencyA: fromToken,
        currencyB: toToken,
        amount,
        fee,
        slippagePercentage,
        gasPrice,
        source,
        onlyPools,
      },
    ],
    queryFn: async () => {
      if (
        !chainId ||
        !fromToken ||
        !toToken ||
        !amount ||
        !slippagePercentage
      ) {
        throw new Error('Missing required parameters for trade quote')
      }

      const params = new URL(`${API_BASE_URL}/quote/v7/${chainId}`)
      params.searchParams.set('referrer', 'sushi')
      params.searchParams.set('tokenIn', getSwapApiTokenAddress(fromToken))
      params.searchParams.set('tokenOut', getSwapApiTokenAddress(toToken))
      params.searchParams.set('amount', amount.amount.toString())
      params.searchParams.set('maxSlippage', `${+slippagePercentage / 100}`)
      params.searchParams.set('fee', `${fee}`)
      params.searchParams.set('feeBy', 'output')
      if (onlyPools)
        onlyPools.forEach((pool) => {
          params.searchParams.append('onlyPools', pool)
        })

      applyPoolExclusion(fromToken, toToken, params.searchParams)

      const res = await fetch(params.toString())
      const json = await res.json()
      const resp2 = tradeValidator02.parse(json)

      const resp1 = apiAdapter02To01(resp2, fromToken, toToken, recipient)

      return resp1
    },
    refetchOnWindowFocus: true,
    refetchInterval: 2500,
    gcTime: 0, // the length of time before inactive data gets removed from the cache
    retry: false, // dont retry on failure, immediately fallback
    select,
    enabled:
      enabled &&
      Boolean(params && chainId && fromToken && toToken && amount && gasPrice),
    queryKeyHashFn: stringify,
  })
}

export const useEvmTradeQuote = (variables: UseEvmTradeParams | undefined) => {
  const {
    chainId,
    fromToken,
    toToken,
    amount,
    slippagePercentage,
    // carbonOffset,
    gasPrice,
    tokenTax,
  } = variables || {}
  const fee = getEvmSwapFee({ fromToken, toToken, fee: variables?.fee })
  const { data: prices } = usePrices({
    chainId,
  })

  const [nativePrice, tokenOutPrice] = useMemo(() => {
    const result = [new Fraction(0), undefined]

    if (prices) {
      if (
        chainId &&
        isEvmWNativeSupported(chainId) &&
        EvmNative.fromChainId(chainId).wrap().address !== zeroAddress
      )
        result[0] = prices.getFraction(
          EvmNative.fromChainId(chainId).wrap().address,
        )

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
        slippagePercentage !== undefined &&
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
              new Percent({
                numerator: Math.floor(+slippagePercentage * 100),
                denominator: 10_000,
              }).toNumber(),
            )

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
          ...getEvmTradeGasCost({
            chainId,
            estimatedGas: data.route.gasSpent,
            gasPrice,
            nativePrice,
          }),
          fee: getFeeString({
            fromToken,
            toToken,
            tokenOutPrice,
            minAmountOut,
            fee,
          }),
          route: data.route,
          status: data.route.status,
          tx: undefined,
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

  return useEvmTradeQuoteQuery(variables && { ...variables, fee }, select)
}
