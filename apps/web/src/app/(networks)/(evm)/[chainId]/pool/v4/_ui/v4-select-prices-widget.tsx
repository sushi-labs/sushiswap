'use client'

import { useIsMounted } from '@sushiswap/hooks'
import {
  Card,
  CardDescription,
  CardHeader,
  classNames,
  FormSection,
  Message,
} from '@sushiswap/ui'
import { type ReactElement, type ReactNode, useCallback } from 'react'
import { Bound } from 'src/lib/constants'
import { PRICE_RANGE_MULTIPLIERS, PriceRange } from 'src/lib/pool/cl'
import { useV4PoolDensityChartData } from 'src/lib/pool/v4'
import type { EvmCurrency, SushiSwapV4ChainId } from 'sushi/evm'
import type { Hex } from 'viem'
import { useConcentratedMintActionHandlers } from '~evm/[chainId]/_ui/concentrated-liquidity-provider'
import { useRangeInput } from '~evm/[chainId]/_ui/concentrated-liquidity-provider/use-range-input'
import {
  getZoomLevels,
  LiquidityChartRangeInputView,
} from '~evm/[chainId]/_ui/liquidity-chart-range-input'
import {
  RangePresetToggles,
  RangePriceInputs,
  RangeStat,
  RangeTokenToggle,
  useRangeRatio,
} from '~evm/[chainId]/_ui/select-prices-widget/range-controls'
import { PoolStartingPrice } from '../../_ui/pool-starting-price'
import type { V4DerivedMintInfo } from './use-v4-derived-mint-info'

const PRICE_RANGE_OPTIONS = [
  { label: 'Full Range', value: PriceRange.FULL_RANGE },
  ...PRICE_RANGE_MULTIPLIERS,
]

interface V4SelectPricesWidgetProps {
  chainId: SushiSwapV4ChainId
  currencyA: EvmCurrency | undefined
  currencyB: EvmCurrency | undefined
  poolId?: Hex
  derived: V4DerivedMintInfo
  switchTokens?(): void
}

export function V4SelectPricesWidget({
  chainId,
  currencyA,
  currencyB,
  poolId,
  derived,
  switchTokens,
}: V4SelectPricesWidgetProps): ReactElement {
  const isMounted = useIsMounted()
  const { price, invertPrice, ticks, poolForPosition, tickSpacing } = derived

  const { onFieldAInput, onFieldBInput } = useConcentratedMintActionHandlers()
  const range = useRangeInput({
    currency0: derived.currency0,
    currency1: derived.currency1,
    invertPrice,
    tickSpacing,
    tickCurrent: poolForPosition?.tickCurrent,
    sqrtRatioX96: poolForPosition?.sqrtRatioX96,
    ticks,
  })
  const { valueRatio, capitalEfficiency } = useRangeRatio(
    price,
    derived.pricesAtTicks,
    invertPrice,
  )
  const presetOptions =
    currencyA && currencyB
      ? [
          ...PRICE_RANGE_OPTIONS,
          {
            label: `${currencyA.symbol ?? currencyA.name} only`,
            value: invertPrice
              ? PriceRange.TOKEN_1_ONLY
              : PriceRange.TOKEN_0_ONLY,
          },
          {
            label: `${currencyB.symbol ?? currencyB.name} only`,
            value: invertPrice
              ? PriceRange.TOKEN_0_ONLY
              : PriceRange.TOKEN_1_ONLY,
          },
        ]
      : PRICE_RANGE_OPTIONS

  // Keep the range and clear the amounts when switching the displayed pair.
  const handleSwitchTokens = useCallback(() => {
    switchTokens?.()
    onFieldAInput('')
    onFieldBInput('')
  }, [switchTokens, onFieldAInput, onFieldBInput])

  const tokenToggle = switchTokens ? (
    <RangeTokenToggle
      currencyA={currencyA}
      currencyB={currencyB}
      invertPrice={invertPrice}
      onSwitch={handleSwitchTokens}
    />
  ) : undefined

  return (
    <FormSection
      title="Range"
      description="Select a price range to provide liquidity. You will not earn any fees when prices move outside of this range."
    >
      <div
        className={classNames(
          'flex flex-col gap-6',
          !currencyA || !currencyB || !tickSpacing
            ? 'opacity-40 pointer-events-none'
            : '',
        )}
      >
        {derived.createPool ? (
          <div className="flex flex-col gap-3">
            {tokenToggle}
            <Message size="sm" variant="muted" className="text-center">
              Select a starting price and deposit liquidity to initialize the
              pool.
            </Message>
            <PoolStartingPrice
              token0={currencyA}
              token1={currencyB}
              value={derived.startPriceValue}
              onValueChange={derived.onStartPriceInput}
            />
            {derived.invalidStartPrice && (
              <Message size="sm" variant="warning">
                Enter a starting price within the supported price limits.
              </Message>
            )}
          </div>
        ) : isMounted && currencyA && currencyB && poolId ? (
          <V4RangeChart
            chainId={chainId}
            poolId={poolId}
            currencyA={currencyA}
            currencyB={currencyB}
            derived={derived}
            priceRange={range.preset}
            onLeftRangeInput={range.setMinPrice}
            onRightRangeInput={range.setMaxPrice}
            tokenToggle={tokenToggle}
          />
        ) : null}
        <RangePresetToggles
          options={presetOptions}
          range={range}
          onDeselect={() => range.setRange(undefined, undefined)}
        />
        <Card>
          <CardHeader>
            <CardDescription className="flex flex-col gap-3 !text-accent-foreground">
              <RangeStat
                label={
                  currencyA && currencyB
                    ? `Token Ratio (${currencyA.symbol} : ${currencyB.symbol})`
                    : 'Token Ratio'
                }
                explainer="This is the ratio of the cash values of the two underlying tokens in this position."
              >
                {valueRatio
                  ? `${(valueRatio[0] * 100).toFixed(0)}% : ${(valueRatio[1] * 100).toFixed(0)}%`
                  : '-'}
              </RangeStat>
              <RangeStat
                label="Capital Efficiency"
                explainer="The narrower the price range, the higher the capital efficiency. 2x means one unit of liquidity here would need 2x the capital in a full range position."
              >
                {capitalEfficiency ? `${capitalEfficiency.toFixed(2)}x` : '-'}
              </RangeStat>
            </CardDescription>
          </CardHeader>
        </Card>
        <RangePriceInputs
          currencyA={currencyA}
          currencyB={currencyB}
          pricesAtTicks={derived.pricesAtTicks}
          ticksAtLimit={derived.ticksAtLimit}
          invertPrice={invertPrice}
          range={range}
        />
      </div>
    </FormSection>
  )
}

function V4RangeChart({
  chainId,
  poolId,
  currencyA,
  currencyB,
  derived: { price, ticksAtLimit, pricesAtTicks, tickSpacing, invertPrice },
  priceRange,
  onLeftRangeInput,
  onRightRangeInput,
  tokenToggle,
}: {
  chainId: SushiSwapV4ChainId
  poolId: Hex
  currencyA: EvmCurrency
  currencyB: EvmCurrency
  derived: V4DerivedMintInfo
  priceRange: PriceRange | undefined
  onLeftRangeInput(input: string): void
  onRightRangeInput(input: string): void
  tokenToggle: ReactNode
}) {
  // Density prices are of currencyA, as the chart's bounds are
  const chart = useV4PoolDensityChartData({
    chainId,
    poolId,
    token0: currencyA,
    token1: currencyB,
    scope: 'range',
  })

  // The form's price, of currencyA, so the chart agrees with the range math
  const currentPrice = price
    ? Number.parseFloat((invertPrice ? price.invert() : price).toSignificant(8))
    : undefined

  return (
    <LiquidityChartRangeInputView
      currencyA={currencyA}
      currencyB={currencyB}
      ticksAtLimit={ticksAtLimit}
      priceRange={priceRange}
      price={currentPrice}
      priceLower={pricesAtTicks[Bound.LOWER]}
      priceUpper={pricesAtTicks[Bound.UPPER]}
      weightLockedCurrencyBase={undefined}
      onLeftRangeInput={onLeftRangeInput}
      onRightRangeInput={onRightRangeInput}
      interactive
      tokenToggle={tokenToggle}
      densityData={{
        isLoading: chart.isLoading,
        error: chart.error,
        data: chart.series,
      }}
      zoomLevels={getZoomLevels(tickSpacing)}
      isSorted={!invertPrice}
    />
  )
}
