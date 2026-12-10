import type { UseEvmTradeParams } from 'src/lib/hooks/react-query/trade/types'
import {
  EvmChainId,
  getEvmCurrencyAddress,
  isEvmWNativeSupported,
  isLaunchpadV2ChainId,
} from 'sushi/evm'
import { isAddress, isAddressEqual } from 'viem'
import { dynamicPoolFee, matchesSingletonPool } from './protocols/singleton'
import type { DirectPool, DirectPoolHint, DirectPoolRoute } from './types'

type PoolSelection = Pick<
  UseEvmTradeParams,
  'chainId' | 'fromToken' | 'toToken'
> & {
  directPool: DirectPoolHint | undefined
}

function getV3Pool(pool: DirectPoolHint): DirectPool | undefined {
  if (!('__typename' in pool)) return pool
  if (pool.__typename !== 'TerminalUniswapV3Pool' || !('rate' in pool.fee))
    return undefined
  const { deployment, chainId } = pool
  const suffix = chainId === EvmChainId.ROBINHOOD ? 'robinhood' : 'arc'
  const protocol =
    deployment === 'sushiswap-v3' || deployment === `sushi-v3-${suffix}`
      ? 'sushiswap-v3'
      : deployment === 'uniswap-v3' || deployment === `uniswap-v3-${suffix}`
        ? 'uniswap-v3'
        : undefined
  if (!protocol) return undefined

  return {
    deployment: protocol,
    address: pool.address,
    feeTier: pool.fee.rate,
    token0: pool.token0.address,
    token1: pool.token1.address,
  }
}

export function resolveDirectPool({
  chainId,
  fromToken,
  toToken,
  directPool,
}: PoolSelection): DirectPoolRoute | undefined {
  if (
    !chainId ||
    !isLaunchpadV2ChainId(chainId) ||
    !fromToken ||
    !toToken ||
    !directPool
  )
    return
  if (fromToken.chainId !== chainId || toToken.chainId !== chainId) return
  if ('chainId' in directPool && directPool.chainId !== chainId) return

  const v3 = getV3Pool(directPool)
  if (v3) {
    if (
      (fromToken.isNative || toToken.isNative) &&
      !isEvmWNativeSupported(chainId)
    )
      return
    const tokenIn = fromToken.wrap().address
    const tokenOut = toToken.wrap().address
    if (!matchesPair(tokenIn, tokenOut, v3.token0, v3.token1)) return
    return {
      chainId,
      pool: {
        deployment: v3.deployment,
        address: v3.address,
        feeTier: v3.feeTier,
      },
      tokenIn,
      tokenOut,
    }
  }

  if (
    !('__typename' in directPool) ||
    directPool.__typename === 'TerminalUniswapV3Pool'
  )
    return
  const tokenIn = getEvmCurrencyAddress(fromToken)
  const tokenOut = getEvmCurrencyAddress(toToken)
  if (
    !matchesPair(
      tokenIn,
      tokenOut,
      directPool.token0.address,
      directPool.token1.address,
    )
  )
    return

  const identity = {
    manager: directPool.manager,
    poolId: directPool.protocolPoolId,
    hooks: directPool.hooks,
    feeTier: 'rate' in directPool.fee ? directPool.fee.rate : dynamicPoolFee,
  }
  const pool =
    directPool.__typename === 'TerminalUniswapV4Pool'
      ? {
          ...identity,
          deployment: 'uniswap-v4' as const,
          tickSpacing: directPool.tickSpacing,
        }
      : {
          ...identity,
          deployment: 'sushiswap-v4' as const,
          parameters: directPool.parameters,
        }

  const route = { chainId, pool, tokenIn, tokenOut }
  return matchesSingletonPool(route) ? route : undefined
}

function matchesPair(
  tokenIn: DirectPoolRoute['tokenIn'],
  tokenOut: DirectPoolRoute['tokenOut'],
  token0: DirectPoolRoute['tokenIn'],
  token1: DirectPoolRoute['tokenOut'],
): boolean {
  return (
    isAddress(token0, { strict: false }) &&
    isAddress(token1, { strict: false }) &&
    !isAddressEqual(tokenIn, tokenOut) &&
    ((isAddressEqual(tokenIn, token0) && isAddressEqual(tokenOut, token1)) ||
      (isAddressEqual(tokenIn, token1) && isAddressEqual(tokenOut, token0)))
  )
}

export function isDirectPoolPair(params: PoolSelection): boolean {
  return Boolean(resolveDirectPool(params))
}
