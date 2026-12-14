import { useQuery } from '@tanstack/react-query'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { Amount } from 'sushi'
import { STELLAR_XLM, StellarChainId, type StellarToken } from 'sushi/stellar'
import { simulateSwapFee } from '~stellar/_common/lib/services/swap-service'
import { SorobanClient } from '~stellar/_common/lib/soroban/client'
import { useBestRoute } from '~stellar/swap/lib/hooks'
import { useSimpleSwapState } from './simple-swap-provider/simple-swap-provider'

type SwapNetworkFee =
  | { status: 'estimated' | 'maximum'; amount: Amount<StellarToken> }
  | { status: 'loading' | 'disconnected' | 'unavailable'; amount?: never }

export function useSimpleSwapNetworkFee(
  amountOutMinimum: bigint,
): SwapNetworkFee {
  const account = useAccount('stellar')
  const {
    token0,
    token1,
    amountIn,
    outputAmount,
    error,
    isLoadingPrice,
    isPriceFetching,
  } = useSimpleSwapState()
  const { route, isFetching, isError } = useBestRoute({
    tokenIn: token0,
    tokenOut: token1,
    amountIn,
  })
  const enabled = Boolean(
    account &&
      amountIn > 0n &&
      amountOutMinimum > 0n &&
      route?.amountOut === outputAmount &&
      !error &&
      !isError &&
      !isLoadingPrice &&
      !isPriceFetching &&
      !isFetching,
  )

  const simulation = useQuery({
    queryKey: [
      'stellar',
      'swap-fee',
      account,
      route?.route,
      route?.pools,
      route?.fees,
      amountIn.toString(),
      amountOutMinimum.toString(),
    ],
    queryFn: () => {
      if (!account || !route) throw new Error('Missing Stellar swap details')
      return simulateSwapFee(account, {
        pools: route.pools,
        path: route.route,
        fees: route.fees,
        recipient: account,
        amountIn,
        amountOutMinimum,
        deadline: Math.floor(Date.now() / 1000) + 600,
      })
    },
    enabled,
    staleTime: 10_000,
    retry: false,
  })
  const inclusion = useQuery({
    queryKey: ['stellar', 'soroban-inclusion-fee'],
    queryFn: async () => {
      const { sorobanInclusionFee } = await SorobanClient.getFeeStats()
      const median = BigInt(sorobanInclusionFee.p50)
      if (median <= 0n) throw new Error('Invalid Stellar inclusion fee')
      return median
    },
    enabled,
    staleTime: 30_000,
    retry: false,
  })

  if (!account) return { status: 'disconnected' }
  if (!enabled || simulation.isError) return { status: 'unavailable' }
  if (!simulation.data || inclusion.isPending) return { status: 'loading' }

  const { resourceFee, maxFee } = simulation.data
  const xlm = STELLAR_XLM[StellarChainId.STELLAR]
  // The bid caps the inclusion fee. Use the recent median charge when available.
  if (
    inclusion.isError ||
    inclusion.data === undefined ||
    resourceFee + inclusion.data >= maxFee
  ) {
    return { status: 'maximum', amount: new Amount(xlm, maxFee) }
  }
  return {
    status: 'estimated',
    amount: new Amount(xlm, resourceFee + inclusion.data),
  }
}
