import { ChartBarIcon, InboxIcon, StopIcon } from '@heroicons/react-v1/solid'
import { SkeletonBox } from '@sushiswap/ui'
import { format } from 'd3'
import { useTheme } from 'next-themes'
import {
  type FC,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Bound } from 'src/lib/constants'
import { formatTypedPriceNumber } from 'src/lib/pool/cl'
import type { Price } from 'sushi'
import {
  type EvmCurrency,
  getPriceRangeWithTokenRatio,
  type SushiSwapV3ChainId,
  SushiSwapV3FeeAmount,
} from 'sushi/evm'
import colors from 'tailwindcss/colors'
import { Chart } from './chart'
import { useDensityChartData } from './hooks'
import type { ChartEntry, HandleType, ZoomLevels } from './types'

const brushKeyToFieldKey: Record<HandleType, 'LOWER' | 'UPPER'> = {
  e: 'LOWER',
  w: 'UPPER',
}

const ZOOM_LEVELS: Record<SushiSwapV3FeeAmount, ZoomLevels> = {
  [SushiSwapV3FeeAmount.LOWEST]: {
    initialMin: 0.999,
    initialMax: 1.001,
    min: 0.00001,
    max: 1.5,
  },
  [SushiSwapV3FeeAmount.LOW]: {
    initialMin: 0.999,
    initialMax: 1.001,
    min: 0.00001,
    max: 1.5,
  },
  [SushiSwapV3FeeAmount.MEDIUM]: {
    initialMin: 0.5,
    initialMax: 2,
    min: 0.00001,
    max: 20,
  },
  [SushiSwapV3FeeAmount.HIGH]: {
    initialMin: 0.5,
    initialMax: 2,
    min: 0.00001,
    max: 20,
  },
  [SushiSwapV3FeeAmount.HIGHER]: {
    initialMin: 0.5,
    initialMax: 2,
    min: 0.00001,
    max: 20,
  },
  [SushiSwapV3FeeAmount.HIGHEST]: {
    initialMin: 0.5,
    initialMax: 2,
    min: 0.00001,
    max: 20,
  },
}

interface InfoBoxProps {
  message?: ReactNode
  icon: ReactNode
}

const InfoBox: FC<InfoBoxProps> = ({ message, icon }) => {
  return (
    <div className="w-full items-center flex flex-col justify-center h-full bg-muted rounded-lg">
      {icon}
      {message && (
        <span className="font-medium text-sm mt-5 text-center p-2.5 text-muted-foreground">
          {message}
        </span>
      )}
    </div>
  )
}

interface RangeChartProps {
  currencyA: EvmCurrency | undefined
  currencyB: EvmCurrency | undefined
  ticksAtLimit: { [_bound in Bound]?: boolean | undefined }
  priceRange: number | undefined
  price: number | undefined
  priceLower?: Price<EvmCurrency, EvmCurrency>
  priceUpper?: Price<EvmCurrency, EvmCurrency>
  weightLockedCurrencyBase: number | undefined
  onLeftRangeInput: (typedValue: string) => void
  onRightRangeInput: (typedValue: string) => void
  interactive: boolean
  hideBrushes?: boolean
  tokenToggle?: ReactNode
}

export function getZoomLevels(tickSpacing: number | undefined): ZoomLevels {
  return ZOOM_LEVELS[
    tickSpacing !== undefined && tickSpacing <= 10
      ? SushiSwapV3FeeAmount.LOW
      : SushiSwapV3FeeAmount.MEDIUM
  ]
}

export function LiquidityChartRangeInput({
  chainId,
  feeAmount,
  ...props
}: RangeChartProps & {
  chainId: SushiSwapV3ChainId
  feeAmount?: SushiSwapV3FeeAmount
}): ReactElement {
  const { currencyA, currencyB } = props
  const densityData = useDensityChartData({
    chainId,
    token0: currencyA,
    token1: currencyB,
    feeAmount,
  })

  return (
    <LiquidityChartRangeInputView
      {...props}
      densityData={densityData}
      isSorted={Boolean(
        currencyA &&
          currencyB &&
          currencyA.wrap().sortsBefore(currencyB.wrap()),
      )}
      zoomLevels={ZOOM_LEVELS[feeAmount ?? SushiSwapV3FeeAmount.MEDIUM]}
      formatBrushPrice={(value) => value.toFixed(6)}
    />
  )
}

export function LiquidityChartRangeInputView({
  currencyA,
  currencyB,
  ticksAtLimit,
  priceRange,
  price,
  priceLower,
  priceUpper,
  weightLockedCurrencyBase,
  onLeftRangeInput,
  onRightRangeInput,
  interactive,
  hideBrushes = false,
  tokenToggle,
  densityData: { isLoading, error, data },
  isSorted,
  zoomLevels,
  formatBrushPrice = formatTypedPriceNumber,
}: RangeChartProps & {
  densityData: {
    isLoading: boolean
    error: unknown
    data: ChartEntry[] | undefined
  }
  isSorted: boolean
  zoomLevels: ZoomLevels
  formatBrushPrice?(value: number): string
}): ReactElement {
  const { resolvedTheme } = useTheme()
  const isDarkMode = resolvedTheme === 'dark'
  const containerRef = useRef<HTMLDivElement>(null)
  const [chartWidth, setChartWidth] = useState(0)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver(([entry]) => {
      const { width } = entry.contentRect
      // Keep the current chart mounted while the pool setup step is visible.
      if (width > 0) setChartWidth(width)
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  const onBrushDomainChangeEnded = useCallback(
    (domain: [number, number], mode: string | undefined) => {
      let leftRangeValue = Number(domain[0])
      const rightRangeValue = Number(domain[1])

      if (leftRangeValue <= 0) {
        leftRangeValue = 1 / 10 ** 6
      }

      // simulate user input for auto-formatting and other validations
      if (
        (!ticksAtLimit[isSorted ? Bound.LOWER : Bound.UPPER] ||
          mode === 'handle' ||
          mode === 'reset') &&
        leftRangeValue > 0
      ) {
        onLeftRangeInput(formatBrushPrice(leftRangeValue))
      }

      if (
        (!ticksAtLimit[isSorted ? Bound.UPPER : Bound.LOWER] ||
          mode === 'reset') &&
        rightRangeValue > 0
      ) {
        // todo: remove this check. Upper bound for large numbers
        // sometimes fails to parse to tick.
        if (rightRangeValue < 1e35) {
          onRightRangeInput(formatBrushPrice(rightRangeValue))
        }
      }
    },
    [
      isSorted,
      onLeftRangeInput,
      onRightRangeInput,
      ticksAtLimit,
      formatBrushPrice,
    ],
  )

  interactive = interactive && Boolean(data?.length)

  const brushDomain: [number, number] | undefined = useMemo(() => {
    const leftPrice = isSorted ? priceLower : priceUpper?.invert()
    const rightPrice = isSorted ? priceUpper : priceLower?.invert()

    return leftPrice && rightPrice
      ? [
          Number.parseFloat(leftPrice?.toSignificant(6)),
          Number.parseFloat(rightPrice?.toSignificant(6)),
        ]
      : undefined
  }, [isSorted, priceLower, priceUpper])

  const brushLabelValue = useCallback(
    (d: 'w' | 'e', x: number) => {
      if (!price) return ''

      if (d === 'w' && ticksAtLimit[isSorted ? Bound.LOWER : Bound.UPPER])
        return '0'
      if (d === 'e' && ticksAtLimit[isSorted ? Bound.UPPER : Bound.LOWER])
        return '∞'

      const percent =
        (x < price ? -1 : 1) *
        ((Math.max(x, price) - Math.min(x, price)) / price) *
        100

      return price
        ? `${format(Math.abs(percent) > 1 ? '.2~s' : '.2~f')(percent)}%`
        : ''
    },
    [isSorted, price, ticksAtLimit],
  )

  const isUninitialized =
    !currencyA || !currencyB || (data === undefined && !isLoading && !error)

  /**
   * If user locked a desired token weight, we need to compute a correct price range when user is brushing.
   * Note that when brushing, the `range` given from the brush event is NOT necessarily equal to what is displayed on the screen.
   */
  const getNewRangeWhenBrushing = useCallback(
    (
      range: [number, number],
      movingHandle: HandleType | undefined,
    ): [number, number] | undefined => {
      if (
        typeof price !== 'number' ||
        !movingHandle ||
        typeof weightLockedCurrencyBase !== 'number'
      )
        return undefined
      try {
        return getPriceRangeWithTokenRatio(
          price,
          range[0],
          range[1],
          brushKeyToFieldKey[movingHandle],
          weightLockedCurrencyBase,
        )
      } catch {
        return undefined
      }
    },
    [price, weightLockedCurrencyBase],
  )

  return (
    <div ref={containerRef} className="grid min-h-56 min-w-0 overflow-hidden">
      {isUninitialized ? (
        <div className="flex flex-col gap-2">
          {tokenToggle}
          <InfoBox
            message="Your position will appear here."
            icon={
              <InboxIcon
                width={16}
                stroke="currentColor"
                className="text-muted-foreground"
              />
            }
          />
        </div>
      ) : isLoading ? (
        <div className="flex flex-col gap-2">
          {tokenToggle}
          <InfoBox icon={<SkeletonBox className="w-full h-full" />} />
        </div>
      ) : error ? (
        <div className="flex flex-col gap-2">
          {tokenToggle}
          <InfoBox
            message="Liquidity data not available."
            icon={
              <StopIcon
                width={16}
                stroke="currentColor"
                className="text-muted-foreground"
              />
            }
          />
        </div>
      ) : !data || data.length === 0 || !price ? (
        <div className="flex flex-col gap-2">
          {tokenToggle}
          <InfoBox
            message="There is no liquidity data."
            icon={
              <ChartBarIcon
                width={16}
                stroke="currentColor"
                className="text-muted-foreground"
              />
            }
          />
        </div>
      ) : chartWidth > 0 ? (
        <Chart
          data={{ series: data, current: price }}
          dimensions={{ width: chartWidth, height: 180 }}
          margins={{ top: 10, right: 2, bottom: 20, left: 0 }}
          styles={{
            area: {
              selection: colors.pink['300'],
              unselection: isDarkMode ? '#292929' : '#f2f2f2',
            },
            brush: {
              handle: {
                west: colors.pink['600'],
                east: colors.pink['600'],
              },
            },
          }}
          interactive={interactive}
          brushLabels={brushLabelValue}
          brushDomain={brushDomain}
          onBrushDomainChange={onBrushDomainChangeEnded}
          getNewRangeWhenBrushing={getNewRangeWhenBrushing}
          zoomLevels={zoomLevels}
          isPriceRangeSet={priceRange !== undefined}
          hideBrushes={hideBrushes}
          tokenToggle={tokenToggle}
        />
      ) : null}
    </div>
  )
}
