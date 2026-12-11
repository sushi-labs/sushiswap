'use client'

import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import { skipToken, useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import type { CurrencyInputProps } from 'src/lib/wagmi/components/web3-input/currency'
import {
  getGasBalanceReserve,
  getSpendableNativeBalance,
} from 'src/lib/wagmi/components/web3-input/currency/native-balance-reserve'
import { Amount } from 'sushi'
import {
  type EvmAddress,
  EvmNative,
  EvmToken,
  evmNativeAddress,
  isEvmAddress,
  isEvmAddressEqual,
} from 'sushi/evm'
import { erc20Abi, formatUnits } from 'viem'
import { usePublicClient } from 'wagmi'
import {
  terminalTransferBalanceQueryKey,
  useTerminalPortfolio,
} from './use-terminal-portfolio'

type TransferCurrency = CurrencyFor<TerminalChainId>

interface TerminalTransferAmount {
  amount: Amount<TransferCurrency> | undefined
  error: string | undefined
  getInputProps(locked: boolean): CurrencyInputProps<TerminalChainId>
  clearAmount(): void
  reset(): void
}

export function useTerminalTransferAmount({
  chainId,
  account,
  enabled = true,
  reserveGas = false,
}: {
  chainId: TerminalChainId
  account: EvmAddress
  enabled?: boolean
  reserveGas?: boolean
}): TerminalTransferAmount {
  const { data: portfolio } = useTerminalPortfolio(
    chainId,
    enabled ? account : undefined,
  )
  const client = usePublicClient({ chainId })
  const [selected, setSelected] = useState<EvmAddress>(evmNativeAddress)
  const [amountText, setAmountText] = useState('')
  const native = EvmNative.fromChainId(chainId)
  const currencies = useMemo(() => {
    const assets: Record<string, TransferCurrency> = {
      [evmNativeAddress.toLowerCase()]: native,
    }
    for (const token of portfolio?.tokens ?? []) {
      const { address, balance, decimals, name, symbol } = token
      if (
        token.chainId === chainId &&
        isEvmAddress(address) &&
        !isEvmAddressEqual(address, evmNativeAddress) &&
        Number.isInteger(decimals) &&
        decimals >= 0 &&
        decimals <= 255 &&
        /^\d+$/.test(balance) &&
        BigInt(balance) > 0n
      ) {
        assets[address.toLowerCase()] = new EvmToken({
          chainId,
          address,
          decimals,
          name,
          symbol,
        })
      }
    }
    return assets
  }, [chainId, native, portfolio])

  const selectedCurrency = currencies[selected.toLowerCase()]
  const tokenAddress = selectedCurrency?.isToken
    ? selectedCurrency.address
    : undefined
  const balance = useQuery({
    queryKey: [
      ...terminalTransferBalanceQueryKey(chainId, account),
      tokenAddress,
    ],
    queryFn:
      enabled && client && selectedCurrency
        ? async () => {
            if (!tokenAddress) {
              return {
                value: await client.getBalance({ address: account }),
                decimals: native.decimals,
              }
            }
            const [value, decimals] = await Promise.all([
              client.readContract({
                address: tokenAddress,
                abi: erc20Abi,
                functionName: 'balanceOf',
                args: [account],
              }),
              client.readContract({
                address: tokenAddress,
                abi: erc20Abi,
                functionName: 'decimals',
              }),
            ])
            return { value, decimals }
          }
        : skipToken,
    refetchInterval: 30_000,
  })

  const currency =
    selectedCurrency?.isToken &&
    balance.data &&
    selectedCurrency.decimals !== balance.data.decimals
      ? new EvmToken({
          chainId,
          address: selectedCurrency.address,
          decimals: balance.data.decimals,
          name: selectedCurrency.name,
          symbol: selectedCurrency.symbol,
        })
      : selectedCurrency
  const available =
    currency && balance.data
      ? new Amount(currency, balance.data.value)
      : undefined
  const portfolioAsset = portfolio?.tokens.find(
    (token) =>
      token.chainId === chainId &&
      token.address.toLowerCase() === selected.toLowerCase() &&
      token.decimals === currency?.decimals,
  )
  const portfolioPrice =
    portfolioAsset?.amountUSD && /^\d+$/.test(portfolioAsset.balance)
      ? portfolioAsset.amountUSD /
        Number(
          formatUnits(BigInt(portfolioAsset.balance), portfolioAsset.decimals),
        )
      : undefined

  const precision = (amountText.split('.')[1] ?? '').replace(/0+$/, '').length
  const parsedAmount =
    currency &&
    available &&
    /^\d*(?:\.\d*)?$/.test(amountText) &&
    precision <= currency.decimals
      ? Amount.tryFromHuman(currency, amountText)
      : undefined
  const reserve = currency && reserveGas ? getGasBalanceReserve(currency) : 0n
  const error = getAmountError({
    currency,
    amountText,
    parsedAmount,
    available,
    reserve,
  })

  function clearAmount(): void {
    setAmountText('')
  }

  function selectAsset(asset: TransferCurrency): void {
    setSelected(asset.isNative ? evmNativeAddress : asset.address)
    clearAmount()
  }

  function getInputProps(locked: boolean): CurrencyInputProps<TerminalChainId> {
    return {
      className: 'rounded-xl bg-secondary p-4',
      type: 'INPUT',
      chainId,
      currency,
      currencies,
      value: amountText,
      onChange: setAmountText,
      onSelect: locked ? undefined : selectAsset,
      fallbackPrice:
        portfolioPrice && Number.isFinite(portfolioPrice) && portfolioPrice > 0
          ? portfolioPrice
          : undefined,
      wallet: {
        account,
        balance: {
          data: available,
          isLoading: balance.isLoading,
          isError: balance.isError,
        },
      },
      disabled: locked || !available,
      disableMaxButton: locked || !available?.gt(0n),
      disableInsufficientBalanceError: true,
    }
  }

  return {
    amount:
      !error && !balance.isError && parsedAmount?.gt(0n)
        ? parsedAmount
        : undefined,
    error,
    getInputProps,
    clearAmount,
    reset: () => {
      setSelected(evmNativeAddress)
      clearAmount()
    },
  }
}

function getAmountError({
  currency,
  amountText,
  parsedAmount,
  available,
  reserve,
}: {
  currency: TransferCurrency | undefined
  amountText: string
  parsedAmount: Amount<TransferCurrency> | undefined
  available: Amount<TransferCurrency> | undefined
  reserve: bigint
}): string | undefined {
  if (!currency) return 'This asset is no longer available in your wallet.'
  if (!amountText || !available) return
  if (!parsedAmount?.gt(0n)) {
    return `Enter a positive amount with up to ${currency.decimals} decimal places.`
  }
  if (parsedAmount.gt(available)) return 'Insufficient balance.'
  if (
    parsedAmount.amount > getSpendableNativeBalance(available.amount, reserve)
  ) {
    return `Leave some ${currency.symbol ?? 'native tokens'} for network fees.`
  }
}
