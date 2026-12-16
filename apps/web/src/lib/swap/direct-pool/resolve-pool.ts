import type { TerminalDefinition } from '@sushiswap/graph-client/data-api'
import type { UseEvmTradeParams } from 'src/lib/hooks/react-query/trade/types'
import {
  type EvmAddress,
  EvmChainId,
  getEvmCurrencyAddress,
  isEvmAddress,
  isEvmWNativeSupported,
  isLaunchpadV2ChainId,
} from 'sushi/evm'
import { isAddressEqual, zeroAddress } from 'viem'
import { dynamicPoolFee, getSingletonKey } from './protocols/singleton'
import type {
  DirectPoolDescriptor,
  DirectPoolHint,
  DirectPoolRoute,
  SingletonPoolDescriptor,
} from './types'

type PoolSelection = Pick<
  UseEvmTradeParams,
  'chainId' | 'fromToken' | 'toToken'
> & {
  directPool: DirectPoolHint | undefined
}

function terminalPool(
  pool: TerminalDefinition,
): DirectPoolDescriptor | SingletonPoolDescriptor | undefined {
  if (pool.__typename === 'TerminalUniswapV3Pool') {
    const suffix = pool.chainId === EvmChainId.ROBINHOOD ? 'robinhood' : 'arc'
    const { deployment, address } = pool
    const feeTier = pool.fee
    if (deployment === 'sushiswap-v3' || deployment === `sushi-v3-${suffix}`) {
      return { deployment: 'sushiswap-v3', address, feeTier }
    }
    if (deployment === 'uniswap-v3' || deployment === `uniswap-v3-${suffix}`) {
      return { deployment: 'uniswap-v3', address, feeTier }
    }
    return
  }

  const identity = {
    manager: pool.manager,
    poolId: pool.protocolPoolId,
    hooks: pool.hook?.address ?? zeroAddress,
    feeTier: pool.hook?.capabilities.includes('SET_SWAP_FEE')
      ? dynamicPoolFee
      : pool.fee,
  }
  switch (pool.__typename) {
    case 'TerminalUniswapV4Pool':
      return {
        ...identity,
        deployment: 'uniswap-v4',
        tickSpacing: pool.tickSpacing,
      }
    case 'TerminalPancakeSwapInfinityPool':
      return {
        ...identity,
        deployment: 'sushiswap-v4',
        parameters: pool.parameters,
      }
  }
}

export function resolveDirectPool({
  chainId,
  fromToken,
  toToken,
  directPool,
}: PoolSelection): DirectPoolRoute | undefined {
  if (
    !directPool ||
    !chainId ||
    !isLaunchpadV2ChainId(chainId) ||
    fromToken?.chainId !== chainId ||
    toToken?.chainId !== chainId
  )
    return

  const terminal = '__typename' in directPool
  if (terminal && directPool.chainId !== chainId) return
  const pool = terminal ? terminalPool(directPool) : directPool
  if (!pool) return

  const token0 = terminal ? directPool.token0.address : directPool.token0
  const token1 = terminal ? directPool.token1.address : directPool.token1
  const tokenIn = getEvmCurrencyAddress(fromToken)
  const tokenOut = getEvmCurrencyAddress(toToken)

  if ('poolId' in pool) {
    if (!matchesPair(tokenIn, tokenOut, token0, token1)) return
    const route = { chainId, pool, tokenIn, tokenOut }
    return getSingletonKey(route) ? route : undefined
  }

  if (
    (fromToken.isNative || toToken.isNative) &&
    !isEvmWNativeSupported(chainId)
  )
    return
  if (
    !matchesPair(
      fromToken.wrap().address,
      toToken.wrap().address,
      token0,
      token1,
    )
  )
    return
  const { deployment, address, feeTier } = pool
  return { chainId, tokenIn, tokenOut, pool: { deployment, address, feeTier } }
}

function matchesPair(
  input: EvmAddress,
  output: EvmAddress,
  token0: EvmAddress,
  token1: EvmAddress,
): boolean {
  return (
    isEvmAddress(token0) &&
    isEvmAddress(token1) &&
    !isAddressEqual(input, output) &&
    ((isAddressEqual(input, token0) && isAddressEqual(output, token1)) ||
      (isAddressEqual(input, token1) && isAddressEqual(output, token0)))
  )
}
