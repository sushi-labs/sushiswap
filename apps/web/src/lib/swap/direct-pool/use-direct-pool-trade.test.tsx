/** @vitest-environment jsdom */

import type { TerminalPoolKey } from '@sushiswap/graph-client/data-api'
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Amount } from 'sushi'
import { EvmChainId, EvmNative, EvmToken } from 'sushi/evm'
import { zeroAddress } from 'viem'
import { expect, it, vi } from 'vitest'
import type { CombinedEvmTradeQueryResult } from './combine-evm-trade-queries'
import { resolveDirectPool } from './resolve-pool'
import type { UseDirectPoolTradeParams } from './types'
import { useTradeWithDirectPool } from './use-direct-pool-trade'

const rpc = vi.hoisted(() => ({
  readContract: vi.fn(async () => [11_000n, 0n, 0, 40_000n]),
  estimateGas: vi.fn(async () => 100_000n),
}))
vi.mock('wagmi', () => ({
  usePublicClient: () => rpc,
}))
vi.mock('~evm/_common/ui/price-provider/price-provider/use-prices', () => ({
  usePrices: () => ({ data: undefined }),
}))

const chainId = EvmChainId.ROBINHOOD
const fromToken = EvmNative.fromChainId(chainId)
const toToken = new EvmToken({
  chainId,
  address: '0x66175075f60c893456ee6a0237ed0f548a9023a2',
  decimals: 18,
  symbol: 'SUSHICAT',
  name: 'Sushi Cat',
})
const address = '0x0da374E5fEFb5cCBCaBd2113Bd7700232fC5B84F'
const params: UseDirectPoolTradeParams = {
  chainId,
  fromToken,
  toToken,
  amount: new Amount(fromToken, 1_000n),
  slippagePercentage: '0.5',
  enabled: true,
  carbonOffset: false,
  sender: zeroAddress,
  fee: 0.0035,
  recipient: zeroAddress,
  directPool: resolveDirectPool({
    chainId,
    fromToken,
    toToken,
    directPool: {
      __typename: 'TerminalUniswapV3Pool',
      key: `${chainId}:${address}` as TerminalPoolKey,
      chainId,
      address,
      dex: 'sushi',
      deployment: 'sushi-v3-robinhood',
      fee: { rate: 10_000 },
      quoteToken: fromToken.wrap().address,
      token0: {
        address: fromToken.wrap().address,
        symbol: 'WETH',
        name: 'Wrapped Ether',
        decimals: 18,
      },
      token1: {
        address: toToken.address,
        symbol: 'SUSHICAT',
        name: 'Sushi Cat',
        decimals: 18,
      },
    },
  }),
}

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

it('previews over HTTP, requotes for execution, and updates gas costs without resimulating', async () => {
  const fetchQuote = vi.fn(async () =>
    Response.json({ amountOut: '10000', gasEstimate: '30000' }),
  )
  vi.stubGlobal('fetch', fetchQuote)
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  notifyManager.setNotifyFunction((callback) => act(callback))
  const client = new QueryClient()
  const root = createRoot(document.createElement('div'))
  let result = idle
  function Probe({
    mode,
    gasPrice,
  }: {
    mode: 'quote' | 'swap'
    gasPrice: bigint
  }) {
    result = useTradeWithDirectPool({ ...params, gasPrice }, idle, mode)
    return null
  }
  function render(mode: 'quote' | 'swap', gasPrice = 1_000_000_000n): void {
    act(() =>
      root.render(
        <QueryClientProvider client={client}>
          <Probe mode={mode} gasPrice={gasPrice} />
        </QueryClientProvider>,
      ),
    )
  }
  try {
    render('quote')
    await vi.waitFor(() => expect(result.data?.amountOut?.amount).toBe(10_000n))
    expect(result.data?.tx).toBeUndefined()
    expect(rpc.readContract).not.toHaveBeenCalled()

    render('swap')
    await vi.waitFor(() => expect(result.data?.tx?.gas).toBe('100000'))
    expect(result.data?.amountOut?.amount).toBe(11_000n)
    expect(result.data?.gasSpent).toBe('0.00018')
    render('swap', 2_000_000_000n)
    expect(result.data?.gasSpent).toBe('0.00036')
    expect(fetchQuote).toHaveBeenCalledTimes(1)
    expect(rpc.readContract).toHaveBeenCalledTimes(1)
    expect(rpc.estimateGas).toHaveBeenCalledTimes(1)
  } finally {
    act(() => root.unmount())
    client.clear()
    notifyManager.setNotifyFunction((callback) => callback())
    vi.unstubAllGlobals()
  }
})
