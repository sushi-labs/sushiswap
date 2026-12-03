import { SlippageToleranceStorageKey } from '@sushiswap/hooks'
import { SkeletonBox } from '@sushiswap/ui'
import { useId } from 'react'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import { TradeStatRow } from '~evm/[chainId]/(trade)/_ui/trade-stat-row'
import { TradeStats } from '~evm/[chainId]/(trade)/_ui/trade-stats'
import { parseSlippageTolerance } from '~stellar/_common/lib/utils/error-helpers'
import {
  warningSeverity,
  warningSeverityClassName,
} from '~stellar/_common/lib/utils/warning-severity'
import { useSimpleSwapState } from './simple-swap-provider/simple-swap-provider'

export const SimpleSwapTradeStats = () => {
  const detailsId = useId()
  const {
    token1,
    amount,
    isLoadingPrice,
    isPriceFetching,
    outputAmount,
    priceImpact,
  } = useSimpleSwapState()

  const [, { slippageTolerance }] = useSlippageTolerance(
    SlippageToleranceStorageKey.Swap,
  )

  const loading =
    Boolean(isLoadingPrice && Number(amount) > 0) || isPriceFetching

  const outputSwapTokenAmount =
    token1 && outputAmount
      ? (Number(outputAmount) / 10 ** token1.decimals).toFixed(6)
      : null

  // Calculate minimum received with slippage
  const minReceivedAmount =
    token1 && outputAmount
      ? (() => {
          const slippagePercent = parseSlippageTolerance(slippageTolerance)
          const slippageBps = Math.floor(slippagePercent * 100)
          const minAmount =
            (outputAmount * BigInt(10000 - slippageBps)) / 10000n
          return (Number(minAmount) / 10 ** token1.decimals).toFixed(6)
        })()
      : null

  return (
    <TradeStats open={Number(amount) > 0} detailsId={detailsId} summary={null}>
      <TradeStatRow
        title="Price impact"
        fontWeight="normal"
        valueClassName={warningSeverityClassName(
          warningSeverity(priceImpact || undefined),
        )}
      >
        {loading ? (
          <SkeletonBox className="h-4 py-0.5 w-[120px] rounded-md" />
        ) : (
          <>
            {priceImpact !== null
              ? `${priceImpact > 0 ? '-' : '+'}${Math.abs(priceImpact).toFixed(2)}`
              : '0.00'}
            %
          </>
        )}
      </TradeStatRow>
      <TradeStatRow title="Est. received" fontWeight="normal">
        {loading ? (
          <SkeletonBox className="h-4 py-0.5 w-[120px] rounded-md" />
        ) : outputSwapTokenAmount ? (
          `${outputSwapTokenAmount} ${token1.symbol}`
        ) : (
          '0.00'
        )}
      </TradeStatRow>
      <TradeStatRow title="Min. received after slippage" fontWeight="normal">
        {loading ? (
          <SkeletonBox className="h-4 py-0.5 w-[120px] rounded-md" />
        ) : minReceivedAmount ? (
          `${minReceivedAmount} ${token1.symbol}`
        ) : (
          '0.00'
        )}
      </TradeStatRow>
    </TradeStats>
  )
}
