/** @vitest-environment jsdom */

import { act, type ReactElement, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Bound } from 'src/lib/constants'
import { SushiSwapV4Pool } from 'src/lib/pool/v4/sdk'
import { EvmChainId, EvmNative, EvmToken, TickMath } from 'sushi/evm'
import { expect, it, vi } from 'vitest'
import {
  ConcentratedLiquidityProvider,
  useConcentratedMintActionHandlers,
} from '~evm/[chainId]/_ui/concentrated-liquidity-provider'
import { getRangePairKey } from '~evm/[chainId]/_ui/concentrated-liquidity-provider/use-concentrated-range'
import { useV4DerivedMintInfo } from './use-v4-derived-mint-info'
import { V4SelectPricesWidget } from './v4-select-prices-widget'

vi.mock('src/lib/pool/v4', () => ({
  useV4PoolDensityChartData: () => ({ series: [] }),
}))

const chainId = EvmChainId.ROBINHOOD
const native = EvmNative.fromChainId(chainId)
const token = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000002',
  decimals: 6,
  name: 'Test token',
  symbol: 'TEST',
})
const pool = new SushiSwapV4Pool({
  currencyA: native,
  currencyB: token,
  fee: 500,
  tickSpacing: 10,
  poolManager: '0x0000000000000000000000000000000000000003',
  sqrtRatioX96: TickMath.getSqrtRatioAtTick(0),
  tickCurrent: 0,
  liquidity: 0n,
})

function Probe(): ReactElement {
  const [inverted, setInverted] = useState(false)
  const { setRange, onFieldAInput, onFieldBInput } =
    useConcentratedMintActionHandlers()
  const result = useV4DerivedMintInfo({
    currencyA: inverted ? token : native,
    currencyB: inverted ? native : token,
    pool,
    isPoolLoading: false,
  })

  return (
    <>
      <button
        type="button"
        id="range"
        onClick={() => {
          const pair = getRangePairKey(pool.currency0, pool.currency1)
          if (!pair) throw new Error('Pool currencies are required')
          setRange(pair, 10, 1000)
          onFieldAInput('1')
        }}
      >
        Set range and amount
      </button>
      <button
        type="button"
        id="invert"
        onClick={() => {
          setInverted(true)
          onFieldBInput('1')
        }}
      >
        Invert prices
      </button>
      <output
        data-lower={result.ticks[Bound.LOWER]}
        data-upper={result.ticks[Bound.UPPER]}
        data-locked-a={result.depositADisabled}
        data-locked-b={result.depositBDisabled}
        data-native={result.position?.mintAmounts.amount0.toString()}
        data-token={result.position?.mintAmounts.amount1.toString()}
      />
    </>
  )
}

it('preserves V4 ticks and the single native deposit when the quote direction changes', () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)

  try {
    act(() =>
      root.render(
        <ConcentratedLiquidityProvider>
          <Probe />
        </ConcentratedLiquidityProvider>,
      ),
    )
    act(() => container.querySelector<HTMLButtonElement>('#range')?.click())
    const output = container.querySelector('output')
    const nativeAmount = output?.dataset.native
    expect(output?.dataset).toMatchObject({
      lower: '10',
      upper: '1000',
      lockedA: 'false',
      lockedB: 'true',
      token: '0',
    })
    expect(BigInt(nativeAmount ?? 0)).toBeGreaterThan(0n)
    expect(BigInt(nativeAmount ?? 0)).toBeLessThanOrEqual(10n ** 18n)

    act(() => container.querySelector<HTMLButtonElement>('#invert')?.click())
    expect(output?.dataset).toMatchObject({
      lower: '10',
      upper: '1000',
      lockedA: 'true',
      lockedB: 'false',
      native: nativeAmount,
      token: '0',
    })
  } finally {
    act(() => root.unmount())
    container.remove()
  }
})

function CreationProbe(): ReactElement {
  const [checked, setChecked] = useState(false)
  const [inverted, setInverted] = useState(false)
  const { setRange, onFieldAInput } = useConcentratedMintActionHandlers()
  const result = useV4DerivedMintInfo({
    currencyA: inverted ? token : native,
    currencyB: inverted ? native : token,
    pool: checked ? null : undefined,
    isPoolLoading: false,
    poolKey: pool.poolKey,
  })

  return (
    <>
      <button type="button" id="checked" onClick={() => setChecked(true)}>
        Confirm uninitialized
      </button>
      <button
        type="button"
        id="start"
        onClick={() => {
          result.onStartPriceInput('3')
          const pair = getRangePairKey(pool.currency0, pool.currency1)
          if (!pair) throw new Error('Pool currencies are required')
          setRange(pair, true, true)
          onFieldAInput('1')
        }}
      >
        Set start price, range, and deposit
      </button>
      <button type="button" id="invert" onClick={() => setInverted(true)}>
        Invert prices
      </button>
      <button
        type="button"
        id="invalid"
        onClick={() => result.onStartPriceInput('0')}
      >
        Enter an invalid price
      </button>
      <output
        data-creation={result.createPool}
        data-price={result.startPriceValue}
        data-invalid-price={result.invalidStartPrice}
        data-pool={result.poolForPosition?.poolId}
        data-sqrt-ratio={result.poolForPosition?.sqrtRatioX96.toString()}
        data-liquidity={result.position?.liquidity.toString()}
      />
    </>
  )
}

it('prepares a first mint only after an uninitialized result and preserves the pool price when inverted', () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  const click = (id: string) =>
    act(() => container.querySelector<HTMLButtonElement>(id)?.click())

  try {
    act(() =>
      root.render(
        <ConcentratedLiquidityProvider>
          <CreationProbe />
        </ConcentratedLiquidityProvider>,
      ),
    )
    const output = container.querySelector('output')
    expect(output?.dataset.creation).toBe('false')
    expect(output?.dataset.pool).toBeUndefined()

    click('#checked')
    expect(output?.dataset.creation).toBe('true')
    expect(output?.dataset.pool).toBeUndefined()

    click('#start')
    expect(output?.dataset.pool).toBe(pool.poolId)
    expect(output?.dataset.price).toBe('3')
    expect(BigInt(output?.dataset.liquidity ?? 0)).toBeGreaterThan(0n)
    const sqrtRatio = output?.dataset.sqrtRatio
    expect(sqrtRatio).toBeDefined()

    click('#invert')
    expect(Number(output?.dataset.price)).toBeCloseTo(1 / 3)
    expect(output?.dataset.sqrtRatio).toBe(sqrtRatio)

    click('#invalid')
    expect(output?.dataset.invalidPrice).toBe('true')
    expect(output?.dataset.pool).toBeUndefined()
    expect(output?.dataset.liquidity).toBeUndefined()
  } finally {
    act(() => root.unmount())
    container.remove()
  }
})

function PresetProbe({
  inverted,
  currentPool,
}: {
  inverted: boolean
  currentPool: SushiSwapV4Pool | null
}): ReactElement {
  const currencyA = inverted ? token : native
  const currencyB = inverted ? native : token
  const derived = useV4DerivedMintInfo({
    currencyA,
    currencyB,
    pool: currentPool,
    poolKey: pool.poolKey,
    isPoolLoading: false,
  })

  return (
    <>
      <V4SelectPricesWidget
        chainId={chainId}
        currencyA={currencyA}
        currencyB={currencyB}
        derived={derived}
      />
      <output
        data-lower={derived.ticks[Bound.LOWER]}
        data-upper={derived.ticks[Bound.UPPER]}
        data-locked-a={derived.depositADisabled}
        data-locked-b={derived.depositBDisabled}
      />
    </>
  )
}

it('selects either V4 deposit token and keeps the range when the quote direction changes', () => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  const render = (currentPool: SushiSwapV4Pool | null, inverted = false) =>
    act(() =>
      root.render(
        <ConcentratedLiquidityProvider>
          <PresetProbe currentPool={currentPool} inverted={inverted} />
        </ConcentratedLiquidityProvider>,
      ),
    )
  const preset = (label: string) => {
    const button = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent === label,
    )
    if (!button) throw new Error(`Missing range preset ${label}`)
    return button
  }
  const nativeOnly = `${native.symbol} only`

  try {
    render(null)
    expect(preset(nativeOnly).disabled).toBe(true)
    expect(preset('TEST only').disabled).toBe(true)

    render(pool)
    act(() => preset(nativeOnly).click())
    const output = container.querySelector('output')
    expect(output?.dataset).toMatchObject({
      lower: '10',
      upper: '887270',
      lockedA: 'false',
      lockedB: 'true',
    })
    expect(preset(nativeOnly).getAttribute('aria-pressed')).toBe('true')

    render(pool, true)
    expect(output?.dataset).toMatchObject({
      lower: '10',
      upper: '887270',
      lockedA: 'true',
      lockedB: 'false',
    })
    expect(preset(nativeOnly).getAttribute('aria-pressed')).toBe('true')

    const movedPool = pool.withSqrtRatioX96(TickMath.getSqrtRatioAtTick(15))
    render(movedPool, true)
    expect(output?.dataset).toMatchObject({
      lower: '10',
      upper: '887270',
      lockedA: 'false',
      lockedB: 'false',
    })
    expect(preset(nativeOnly).getAttribute('aria-pressed')).toBe('false')

    act(() => preset('TEST only').click())
    expect(output?.dataset).toMatchObject({
      lower: '-887270',
      upper: '10',
      lockedA: 'false',
      lockedB: 'true',
    })
    expect(preset('TEST only').getAttribute('aria-pressed')).toBe('true')

    act(() => preset('Full Range').click())
    expect(output?.dataset).toMatchObject({
      lockedA: 'false',
      lockedB: 'false',
    })
    expect(preset('TEST only').getAttribute('aria-pressed')).toBe('false')

    render(pool.withSqrtRatioX96(TickMath.MIN_SQRT_RATIO))
    expect(preset(nativeOnly).disabled).toBe(false)
    expect(preset('TEST only').disabled).toBe(true)
  } finally {
    act(() => root.unmount())
    container.remove()
  }
})
