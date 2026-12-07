import type {
  SmartPoolChainId,
  SmartPoolsV1,
} from '@sushiswap/graph-client/data-api'
import { useMemo } from 'react'
import { Amount } from 'sushi'
import { EvmToken } from 'sushi/evm'
import type { Address } from 'viem'
import {
  type PriceMap,
  usePrices,
} from '~evm/_common/ui/price-provider/price-provider/use-prices'
import { useSmartPools } from './use-smart-pools'
import {
  type SteerAccountPosition,
  useSteerAccountPositions,
} from './use-steer-account-position'

interface UseSteerAccountPositionsExtended {
  account: Address | undefined
  enabled?: boolean
  chainId: SmartPoolChainId
}

export type SteerAccountPositionExtended = SteerAccountPosition & {
  vault: SmartPoolsV1[number]
  token0: EvmToken
  token1: EvmToken
  token0Amount: Amount<EvmToken>
  token1Amount: Amount<EvmToken>
  token0AmountUSD: number
  token1AmountUSD: number
  totalAmountUSD: number
}

export type SteerAccountPositionVault = SteerAccountPositionExtended['vault']

type SteerAccountPositionWithValueStatus = SteerAccountPositionExtended & {
  hasCompleteValue: boolean
}

export function extendSteerAccountPositions(
  positions: readonly SteerAccountPosition[],
  vaults: SmartPoolsV1,
  prices: PriceMap | undefined,
): SteerAccountPositionWithValueStatus[] {
  const vaultsById = new Map(vaults.map((vault) => [vault.id, vault]))

  return positions.flatMap((position) => {
    if (position.steerTokenBalance <= 0n) return []

    const vault = vaultsById.get(position.id)
    if (!vault) return []

    const token0 = new EvmToken(vault.token0)
    const token1 = new EvmToken(vault.token1)
    const token0Price = prices?.getFraction(token0.address)
    const token1Price = prices?.getFraction(token1.address)
    const token0Amount = new Amount(token0, position.token0Balance)
    const token1Amount = new Amount(token1, position.token1Balance)
    const token0AmountUSD = token0Price
      ? Number(token0Amount.mul(token0Price).toSignificant(8))
      : 0
    const token1AmountUSD = token1Price
      ? Number(token1Amount.mul(token1Price).toSignificant(8))
      : 0

    return {
      ...position,
      vault,
      token0,
      token1,
      token0Amount,
      token1Amount,
      token0AmountUSD,
      token1AmountUSD,
      totalAmountUSD: token0AmountUSD + token1AmountUSD,
      hasCompleteValue:
        (position.token0Balance === 0n || token0Price !== undefined) &&
        (position.token1Balance === 0n || token1Price !== undefined),
    }
  })
}

export function useSteerAccountPositionsExtended({
  account,
  enabled = true,
  chainId,
}: UseSteerAccountPositionsExtended): {
  data: SteerAccountPositionExtended[] | undefined
  isError: boolean
  isLoading: boolean
} {
  const { data: prices, isLoading: isPricesLoading } = usePrices({ chainId })

  const {
    data: smartPools,
    isError: isVaultsError,
    isLoading: isVaultsLoading,
  } = useSmartPools({ chainId }, Boolean(enabled && account))

  const vaultIds = useMemo(() => smartPools?.map(({ id }) => id), [smartPools])

  const {
    data: positions,
    isError,
    isLoading,
  } = useSteerAccountPositions({
    account,
    vaultIds,
    enabled,
  })

  const data = useMemo(() => {
    if (!smartPools || !positions) return undefined
    return extendSteerAccountPositions(positions, smartPools, prices)
  }, [smartPools, prices, positions])

  return {
    data,
    isError: isError || isVaultsError,
    isLoading:
      isLoading || isVaultsLoading || Boolean(data?.length && isPricesLoading),
  }
}
