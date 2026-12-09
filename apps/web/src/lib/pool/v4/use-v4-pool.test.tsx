import { renderToStaticMarkup } from 'react-dom/server'
import {
  computeSushiSwapV4PoolId,
  getSushiSwapV4PoolKey,
} from 'src/lib/pool/v4/sdk'
import {
  EvmChainId,
  EvmNative,
  EvmToken,
  SUSHISWAP_V4_CL_POOL_MANAGER,
} from 'sushi/evm'
import { expect, it, vi } from 'vitest'
import { useV4PoolForCreation } from './use-v4-pool'
import type { V4PoolSlot0 } from './use-v4-pool-state'

const mocks = vi.hoisted(() => ({
  useV4PoolSlot0:
    vi.fn<
      () => {
        data: V4PoolSlot0
        isLoading: boolean
        error: Error
      }
    >(),
}))

vi.mock('./use-v4-pool-state', () => ({
  useV4PoolSlot0: mocks.useV4PoolSlot0,
}))

const chainId = EvmChainId.ROBINHOOD
const currencyA = EvmNative.fromChainId(chainId)
const currencyB = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000001',
  name: 'Test token',
  symbol: 'TEST',
  decimals: 18,
})
const feeConfig = { fee: 500, tickSpacing: 10 }
const poolKey = getSushiSwapV4PoolKey({
  currencyA,
  currencyB,
  poolManager: SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
  ...feeConfig,
})
const poolId = computeSushiSwapV4PoolId(poolKey)

it.each([true, false])(
  'keeps cached pool state and the refresh error (initialized: %s)',
  (isInitialized) => {
    const error = new Error('RPC unavailable')
    mocks.useV4PoolSlot0.mockReturnValueOnce({
      data: {
        poolKey,
        sqrtPriceX96: isInitialized ? 2n ** 96n : 0n,
        liquidity: 0n,
        tick: 0,
        tickSpacing: feeConfig.tickSpacing,
        isInitialized,
      },
      isLoading: false,
      error,
    })

    function PoolProbe() {
      const pool = useV4PoolForCreation({
        chainId,
        currencyA,
        currencyB,
        feeConfig,
      })
      expect(pool.error).toBe(error)
      expect(pool.isLoading).toBe(false)
      expect(pool.data?.poolId ?? pool.data).toBe(isInitialized ? poolId : null)
      return null
    }

    renderToStaticMarkup(<PoolProbe />)
  },
)
