import type { LifiXSwapSupportedChainId } from 'src/config'
import type { UseCrossChainTradeStepReturn } from 'src/lib/hooks/react-query'
import type { UseLifiXSwapSelectedTradeRouteReturn } from '../xswap-provider'

// A refreshed route has a new step query key. Its estimates can fill the
// review while the executable transaction for that route is being prepared.
export function getReviewStep<
  TChainId0 extends LifiXSwapSupportedChainId,
  TChainId1 extends LifiXSwapSupportedChainId,
>(
  step: UseCrossChainTradeStepReturn<TChainId0, TChainId1> | undefined,
  route: UseLifiXSwapSelectedTradeRouteReturn<TChainId0, TChainId1> | undefined,
): UseCrossChainTradeStepReturn<TChainId0, TChainId1> | undefined {
  if (step || !route) return step

  return {
    ...route.step,
    transactionRequest: undefined,
    tokenIn: route.tokenIn,
    tokenOut: route.tokenOut,
    amountIn: route.amountIn,
    amountOut: route.amountOut,
    amountOutMin: route.amountOutMin,
    priceImpact: route.priceImpact,
  }
}
