import { SkeletonBox } from '@sushiswap/ui'
import { type ReactElement, useEffect, useId, useState } from 'react'
import { useAmountUsd } from 'src/lib/hooks/use-amount-usd'
import { formatUSD, Price } from 'sushi'
import { TokenRate } from '~evm/[chainId]/(trade)/_ui/token-rate'
import { TradeStatRow } from '~evm/[chainId]/(trade)/_ui/trade-stat-row'
import {
  TradeStats,
  TradeStatsSummary,
  TradeStatsToggle,
} from '~evm/[chainId]/(trade)/_ui/trade-stats'
import {
  warningSeverity,
  warningSeverityClassName,
} from '~stellar/_common/lib/utils/warning-severity'
import { useSimpleSwapState } from './simple-swap-provider/simple-swap-provider'
import { useSimpleSwapNetworkFee } from './use-simple-swap-network-fee'
import { useSimpleSwapSlippage } from './use-simple-swap-slippage'

export function SimpleSwapTradeStats(): ReactElement | null {
  const detailsId = useId()
  const [open, setOpen] = useState(false)
  const [inverted, setInverted] = useState(false)
  const {
    token0,
    token1,
    amountIn,
    error,
    isLoadingPrice,
    isPriceFetching,
    outputAmount,
    priceImpact,
  } = useSimpleSwapState()

  const { amountOutMinimum } = useSimpleSwapSlippage(outputAmount)
  const fee = useSimpleSwapNetworkFee(amountOutMinimum)
  const { data: feeUsd } = useAmountUsd({ amount: fee.amount })

  const loading = isLoadingPrice || isPriceFetching
  const showStats = amountIn > 0n && !error && (loading || outputAmount > 0n)

  useEffect(() => {
    if (!showStats) {
      setOpen(false)
      setInverted(false)
    }
  }, [showStats])

  if (!showStats) return null

  const price = loading
    ? undefined
    : new Price({
        base: token1,
        quote: token0,
        numerator: amountIn,
        denominator: outputAmount,
      })
  const rate = inverted ? price?.invert() : price

  const outputSwapTokenAmount =
    token1 && outputAmount
      ? (Number(outputAmount) / 10 ** token1.decimals).toFixed(6)
      : null

  const minReceivedAmount = (
    Number(amountOutMinimum) /
    10 ** token1.decimals
  ).toFixed(6)
  const feeLabel =
    fee.status === 'maximum' ? 'Max. network fee' : 'Est. network fee'
  const feeXlm = fee.amount ? `${fee.amount.toString()} XLM` : undefined
  const feeDollars = feeUsd !== undefined ? formatUSD(feeUsd) : undefined
  const unavailable =
    fee.status === 'disconnected'
      ? 'Connect wallet to estimate'
      : 'Estimate unavailable'
  const feeSkeleton = <SkeletonBox className="h-4 w-[60px]" />

  return (
    <TradeStats
      open={open}
      detailsId={detailsId}
      summary={
        <TradeStatsSummary
          className={loading ? undefined : 'flex-wrap text-muted-foreground'}
          isLoading={loading}
          feeClassName="ml-auto gap-1"
          gasIconClassName="h-3"
          fee={
            fee.status === 'loading' ? (
              feeSkeleton
            ) : feeXlm ? (
              <span title={`${feeLabel} ${feeXlm}`}>
                {fee.status === 'maximum' ? '≤ ' : null}
                {feeDollars ?? feeXlm}
              </span>
            ) : (
              <span title={unavailable}>N/A</span>
            )
          }
          rate={
            <TokenRate
              baseSymbol={rate?.base.symbol}
              quoteSymbol={rate?.quote.symbol}
              rate={rate?.toSignificant(6)}
              isLoading={loading}
              aria-label="Invert exchange rate"
              onInvert={() => setInverted((value) => !value)}
            />
          }
        >
          <TradeStatsToggle
            collapsed={!open}
            detailsId={detailsId}
            onClick={() => setOpen((value) => !value)}
          />
        </TradeStatsSummary>
      }
    >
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
        ) : (
          `${minReceivedAmount} ${token1.symbol}`
        )}
      </TradeStatRow>
      <TradeStatRow title={feeLabel} fontWeight="normal">
        {loading || fee.status === 'loading' ? (
          feeSkeleton
        ) : feeXlm ? (
          <>
            {feeXlm}
            {feeDollars ? ` (${feeDollars})` : null}
          </>
        ) : (
          unavailable
        )}
      </TradeStatRow>
    </TradeStats>
  )
}
