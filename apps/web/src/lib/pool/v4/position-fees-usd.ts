import type { V4Position } from '@sushiswap/graph-client/data-api'
import { type EvmAddress, EvmNative, evmNativeAddress } from 'sushi/evm'
import { formatUnits, zeroAddress } from 'viem'

export function getV4PositionFeesUsd(
  position: V4Position,
  getPrice: ((address: EvmAddress) => number | undefined) | undefined,
): number | null {
  const { pool, pendingFees } = position
  if (!pendingFees) return null

  function getValue(
    amount: bigint,
    address: EvmAddress,
    decimals: number,
  ): number | null {
    if (amount === 0n) return 0
    const tokenAddress =
      address === evmNativeAddress || address === zeroAddress
        ? EvmNative.fromChainId(position.chainId).wrap().address
        : address
    const price = getPrice?.(tokenAddress)
    return price === undefined
      ? null
      : Number(formatUnits(amount, decimals)) * price
  }

  const value0 = getValue(pendingFees.amount0, pool.currency0, pool.decimals0)
  const value1 = getValue(pendingFees.amount1, pool.currency1, pool.decimals1)
  return value0 === null || value1 === null ? null : value0 + value1
}
