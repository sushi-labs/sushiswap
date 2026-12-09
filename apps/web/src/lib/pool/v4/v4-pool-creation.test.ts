import {
  computeSushiSwapV4PoolId,
  decodeSushiSwapV4CLPoolParameters,
} from 'src/lib/pool/v4/sdk'
import {
  EvmChainId,
  EvmNative,
  EvmToken,
  SUSHISWAP_V4_CL_POOL_MANAGER,
} from 'sushi/evm'
import { zeroAddress } from 'viem'
import { expect, it } from 'vitest'
import { getV4CreationPoolKey } from './v4-pool-creation'

const chainId = EvmChainId.ROBINHOOD
const native = EvmNative.fromChainId(chainId)
const token = new EvmToken({
  chainId,
  address: '0x0000000000000000000000000000000000000010',
  decimals: 6,
  name: 'Test token',
  symbol: 'TEST',
})
const params = {
  chainId,
  currencyA: native,
  currencyB: token,
  feeConfig: { fee: 0, tickSpacing: 10 },
}

it('builds the same static pool key in either order and keeps native as the zero address', () => {
  const key = getV4CreationPoolKey(params)
  expect(key).toBeDefined()
  if (!key) throw new Error('Expected a pool key')
  expect(key).toMatchObject({
    currency0: zeroAddress,
    currency1: token.address,
    hooks: zeroAddress,
    poolManager: SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
    fee: 0,
  })
  expect(decodeSushiSwapV4CLPoolParameters(key.parameters)).toEqual({
    tickSpacing: 10,
    hooksRegistration: 0,
  })
  expect(
    getV4CreationPoolKey({ ...params, currencyA: token, currencyB: native }),
  ).toEqual(key)
  const differentSpacing = getV4CreationPoolKey({
    ...params,
    feeConfig: { ...params.feeConfig, tickSpacing: 11 },
  })
  if (!differentSpacing) throw new Error('Expected a pool key')
  expect(computeSushiSwapV4PoolId(differentSpacing)).not.toEqual(
    computeSushiSwapV4PoolId(key),
  )
})

it.each([
  { fee: -1, tickSpacing: 1 },
  { fee: 1_000_001, tickSpacing: 1 },
  { fee: 0.5, tickSpacing: 1 },
  { fee: 0, tickSpacing: 0 },
  { fee: 0, tickSpacing: 1.5 },
  { fee: 0, tickSpacing: 32_768 },
])('rejects invalid fee or tick spacing $fee/$tickSpacing', (feeConfig) => {
  expect(getV4CreationPoolKey({ ...params, feeConfig })).toBeUndefined()
})

it('includes the selected hook address and its registration in the pool identity', () => {
  const hook = {
    address: '0x0000000000000000000000000000000000000020',
    bitmap: 0x440,
  } as const
  const withHook = getV4CreationPoolKey({ ...params, hook })
  const withoutHook = getV4CreationPoolKey(params)
  if (!withHook || !withoutHook) throw new Error('Expected pool keys')

  expect(withHook.hooks).toBe(hook.address)
  expect(decodeSushiSwapV4CLPoolParameters(withHook.parameters)).toEqual({
    tickSpacing: params.feeConfig.tickSpacing,
    hooksRegistration: hook.bitmap,
  })
  expect(computeSushiSwapV4PoolId(withHook)).not.toBe(
    computeSushiSwapV4PoolId(withoutHook),
  )
})

it('rejects identical currencies and currencies from another chain', () => {
  expect(getV4CreationPoolKey({ ...params, currencyB: native })).toBeUndefined()
  expect(
    getV4CreationPoolKey({
      ...params,
      currencyB: EvmNative.fromChainId(EvmChainId.ETHEREUM),
    }),
  ).toBeUndefined()
})
