'use client'

import {
  getPortfolioWallet,
  getTokenListBalances,
  type PortfolioWallet,
  type TerminalChainId,
  type TokenListBalances,
} from '@sushiswap/graph-client/data-api'
import { skipToken, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { getPortfolioTokenTotals } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/get-portfolio-token-totals'
import {
  type EvmAddress,
  EvmNative,
  evmNativeAddress,
  isEvmAddress,
} from 'sushi/evm'
import { formatUnits } from 'viem'
import {
  type PriceMap,
  usePrices,
} from '~evm/_common/ui/price-provider/price-provider/use-prices'

type TerminalPortfolio = Omit<PortfolioWallet, 'totalUSD'> & {
  totalUSD: number | null
}

const valuationInterval = 30 * 60_000

export function terminalPortfolioQueryKey(
  chainId: TerminalChainId,
  address: EvmAddress | undefined,
) {
  return ['terminal', 'wallet', chainId, address?.toLowerCase()] as const
}

export function terminalTransferBalanceQueryKey(
  chainId: TerminalChainId,
  address: EvmAddress,
) {
  return [
    'terminal',
    'transfer-balance',
    chainId,
    address.toLowerCase(),
  ] as const
}

export function useTerminalPortfolio(
  chainId: TerminalChainId,
  address: EvmAddress | undefined,
) {
  const balances = useQuery({
    queryKey: terminalPortfolioQueryKey(chainId, address),
    queryFn: address
      ? () =>
          getTokenListBalances({
            chainId,
            account: address,
            includeNative: true,
          })
      : skipToken,
    refetchInterval: 30_000,
  })
  const valuation = useQuery({
    queryKey: ['terminal', 'wallet-valuation', chainId, address?.toLowerCase()],
    // PortfolioWallet has a per-address daily quota. Cache failures too, so
    // opening the wallet or confirming a transfer only refreshes balances.
    queryFn: address
      ? () =>
          getPortfolioWallet(
            { evmAddress: address, chainIds: [chainId] },
            { timeout: 10_000 },
          ).catch(() => null)
      : skipToken,
    staleTime: valuationInterval,
    refetchInterval: valuationInterval,
    refetchOnWindowFocus: false,
  })
  const { data: prices } = usePrices({ chainId, enabled: Boolean(address) })

  const data = useMemo((): TerminalPortfolio | undefined => {
    if (!balances.data) {
      if (balances.isError && valuation.data) {
        const { tokens, totalUSD } = valuation.data
        return {
          ...valuation.data,
          status: 'PARTIAL',
          totalUSD: hasOnlyUnpricedTokens(tokens) ? null : totalUSD,
        }
      }
      return undefined
    }

    return valueBalances(
      chainId,
      balances.data,
      valuation.data,
      prices,
      balances.isError,
    )
  }, [balances.data, balances.isError, chainId, prices, valuation.data])
  const isLoading =
    balances.isLoading ||
    (balances.isError && !balances.data && valuation.isLoading)

  return {
    data,
    isLoading,
    isPending: balances.isPending || isLoading,
    isError: balances.isError && !isLoading,
    refetch: balances.refetch,
  }
}

function valueBalances(
  chainId: TerminalChainId,
  balances: TokenListBalances<TerminalChainId>,
  valuation: PortfolioWallet | null | undefined,
  prices: PriceMap<TerminalChainId> | undefined,
  isStale: boolean,
): TerminalPortfolio {
  const indexed = new Map(
    valuation?.tokens.map((token) => [token.address.toLowerCase(), token]),
  )
  const native = EvmNative.fromChainId(chainId)
  const tokens = balances.flatMap((token) => {
    const { address, balance, decimals, id, name, symbol } = token
    if (
      !isEvmAddress(address) ||
      !Number.isInteger(decimals) ||
      decimals < 0 ||
      decimals > 255 ||
      !/^\d*[1-9]\d*$/.test(balance)
    ) {
      return []
    }

    const key = address.toLowerCase()
    const snapshot = indexed.get(key)
    const sameBalance =
      snapshot?.balance === balance && snapshot.decimals === decimals
    const quantity = Number(formatUnits(BigInt(balance), decimals))
    const priceAddress =
      key === evmNativeAddress.toLowerCase() ? native.wrap().address : address
    const price = prices?.get(priceAddress)
    const liveValue = price === undefined ? undefined : price * quantity
    let amountUSD = sameBalance ? snapshot.amountUSD : null
    if (liveValue !== undefined && Number.isFinite(liveValue)) {
      amountUSD = liveValue
    }

    return [
      {
        id,
        chainId,
        address,
        name,
        symbol,
        decimals,
        balance,
        amountUSD,
        amountUSD24Change: sameBalance ? snapshot.amountUSD24Change : null,
        price24hChange: snapshot?.price24hChange ?? null,
      },
    ]
  })
  const totals = getPortfolioTokenTotals(tokens)

  return {
    ...totals,
    totalUSD: hasOnlyUnpricedTokens(tokens) ? null : totals.totalUSD,
    status: isStale ? 'PARTIAL' : 'SUCCESS',
    tokens,
  }
}

function hasOnlyUnpricedTokens(
  tokens: readonly PortfolioWallet['tokens'][number][],
): boolean {
  return tokens.length > 0 && tokens.every((token) => token.amountUSD === null)
}
