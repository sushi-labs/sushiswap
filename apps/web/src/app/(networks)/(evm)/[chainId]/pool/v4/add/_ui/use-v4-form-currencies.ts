'use client'

import { isV4NativeCurrencyEnabled } from 'src/lib/pool/v4'
import { useTokenWithCache } from 'src/lib/wagmi/hooks/tokens/use-token-with-cache'
import {
  currencyFromShortCurrencyName,
  type EvmCurrency,
  EvmNative,
  evmNativeAddress,
  isEvmAddress,
  isShortCurrencyName,
  type SushiSwapV4ChainId,
} from 'sushi/evm'
import { zeroAddress } from 'viem'

function useFormCurrency(
  chainId: SushiSwapV4ChainId,
  id: string | null,
): EvmCurrency | undefined {
  const isNative =
    id === 'NATIVE' ||
    id?.toLowerCase() === evmNativeAddress ||
    id === zeroAddress
  const token = useTokenWithCache({
    chainId,
    address: id && !isNative && isEvmAddress(id) ? id : undefined,
    keepPreviousData: false,
  })

  if (isNative) {
    return isV4NativeCurrencyEnabled(chainId)
      ? EvmNative.fromChainId(chainId)
      : undefined
  }
  if (id && isShortCurrencyName(chainId, id)) {
    const currency = currencyFromShortCurrencyName(chainId, id)
    return currency.isNative && !isV4NativeCurrencyEnabled(chainId)
      ? undefined
      : currency
  }
  return token.data
}

function setCurrencyParam(
  params: URLSearchParams,
  key: 'fromCurrency' | 'toCurrency',
  currency: EvmCurrency | undefined,
): void {
  if (currency) {
    params.set(key, currency.isNative ? 'NATIVE' : currency.address)
  } else {
    params.delete(key)
  }
}

interface V4FormCurrencies {
  token0: EvmCurrency | undefined
  token1: EvmCurrency | undefined
  setToken0(currency: EvmCurrency): void
  setToken1(currency: EvmCurrency): void
  switchTokens(): void
}

export function useV4FormCurrencies({
  chainId,
  searchParams,
  updateSearchParams,
  onPairChange,
}: {
  chainId: SushiSwapV4ChainId
  searchParams: URLSearchParams
  updateSearchParams(params: URLSearchParams): void
  onPairChange(): void
}): V4FormCurrencies {
  const token0 = useFormCurrency(chainId, searchParams.get('fromCurrency'))
  const toCurrency = useFormCurrency(chainId, searchParams.get('toCurrency'))
  const token1 = token0 && toCurrency?.isSame(token0) ? undefined : toCurrency

  function setPair(
    a: EvmCurrency | undefined,
    b: EvmCurrency | undefined,
  ): void {
    const params = new URLSearchParams(searchParams)
    setCurrencyParam(params, 'fromCurrency', a)
    setCurrencyParam(params, 'toCurrency', b)
    updateSearchParams(params)
  }

  return {
    token0,
    token1,
    setToken0(currency) {
      if (token0?.isSame(currency)) return
      onPairChange()
      setPair(currency, token1?.isSame(currency) ? token0 : token1)
    },
    setToken1(currency) {
      if (token1?.isSame(currency)) return
      onPairChange()
      setPair(token0?.isSame(currency) ? token1 : token0, currency)
    },
    switchTokens() {
      setPair(token1, token0)
    },
  }
}
