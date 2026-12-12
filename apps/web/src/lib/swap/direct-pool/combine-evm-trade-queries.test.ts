import type { UseEvmTradeReturn } from 'src/lib/hooks/react-query/trade/types'
import { Amount } from 'sushi'
import { EvmChainId, USDC } from 'sushi/evm'
import { zeroAddress } from 'viem'
import { describe, expect, it } from 'vitest'
import {
  type CombinedEvmTradeQueryResult,
  combineEvmTradeQueries,
  getBetterTrade,
} from './combine-evm-trade-queries'

const idle: CombinedEvmTradeQueryResult = {
  data: undefined,
  error: null,
  isError: false,
  isFetched: false,
  isFetching: false,
  isInitialLoading: false,
  isLoading: false,
  isSuccess: false,
}
const loading = {
  ...idle,
  isFetching: true,
  isInitialLoading: true,
  isLoading: true,
}
const failed = {
  ...idle,
  error: new Error('Simulation failed'),
  isError: true,
  isFetched: true,
}

function trade(output: bigint): UseEvmTradeReturn {
  return {
    amountIn: undefined,
    amountOut: new Amount(USDC[EvmChainId.ARC], output),
    minAmountOut: undefined,
    swapPrice: undefined,
    priceImpact: undefined,
    gasSpent: undefined,
    gasSpentUsd: undefined,
    route: undefined,
    status: 'Success',
    tx: { from: zeroAddress, to: zeroAddress, data: '0x5f3bd1c8' },
    tokenTax: undefined,
    fee: undefined,
    routingSource: undefined,
  }
}

const aggregator = {
  ...idle,
  isSuccess: true,
  isFetched: true,
  data: trade(100n),
}
const direct = { ...idle, isSuccess: true, isFetched: true, data: trade(101n) }

describe('combineEvmTradeQueries', () => {
  it('uses the entire winning trade and favors the aggregator on ties', () => {
    expect(getBetterTrade(aggregator.data, direct.data)).toBe(direct.data)
    expect(getBetterTrade(aggregator.data, trade(100n))).toBe(aggregator.data)
    expect(getBetterTrade(aggregator.data, trade(99n))).toBe(aggregator.data)
    expect(getBetterTrade(undefined, trade(0n))).toBeUndefined()
  })

  it('keeps NoWay for display unless the direct pool has a valid quote', () => {
    const noWay = { ...trade(0n), status: 'NoWay', tx: undefined }
    expect(getBetterTrade(noWay, undefined)).toBe(noWay)
    expect(getBetterTrade(noWay, direct.data)).toBe(direct.data)
  })

  it('preserves the aggregator state without a direct pool', () => {
    expect(combineEvmTradeQueries(aggregator, undefined)).toEqual(aggregator)
    expect(combineEvmTradeQueries(failed, undefined)).toEqual(failed)
  })

  it('shows the first quote but waits for both initial simulations before submitting', () => {
    expect(combineEvmTradeQueries(aggregator, loading)).toEqual({
      ...aggregator,
      isFetching: true,
    })
    expect(combineEvmTradeQueries(aggregator, loading, 'swap')).toEqual(loading)
    expect(combineEvmTradeQueries(loading, direct, 'swap')).toEqual(loading)
    expect(combineEvmTradeQueries(aggregator, direct, 'swap')).toEqual(direct)
  })

  it('allows a good route to win when the other simulation failed with cached data', () => {
    const stale = { ...failed, data: trade(200n) }
    expect(combineEvmTradeQueries(aggregator, stale, 'swap')).toEqual(
      aggregator,
    )
    expect(combineEvmTradeQueries(stale, direct, 'swap')).toEqual(direct)
    expect(combineEvmTradeQueries(stale, stale, 'swap')).toEqual(failed)
  })

  it('keeps the available swap executable while a failed route polls again', () => {
    const retrying = { ...loading, isFetched: true }
    expect(combineEvmTradeQueries(retrying, direct, 'swap')).toEqual({
      ...direct,
      isFetching: true,
    })
    expect(combineEvmTradeQueries(aggregator, retrying, 'swap')).toEqual({
      ...aggregator,
      isFetching: true,
    })
  })

  it('does not select a quote without calldata for a swap', () => {
    const quote = { ...aggregator, data: { ...trade(200n), tx: undefined } }
    expect(combineEvmTradeQueries(quote, direct, 'swap')).toEqual(direct)
    expect(combineEvmTradeQueries(quote, idle, 'swap').isError).toBe(true)
  })

  it('reports an error only after both sources have settled without data', () => {
    expect(combineEvmTradeQueries(loading, loading)).toEqual(loading)
    expect(combineEvmTradeQueries(failed, loading)).toEqual(loading)
    expect(combineEvmTradeQueries(failed, idle)).toEqual(failed)
  })
})
