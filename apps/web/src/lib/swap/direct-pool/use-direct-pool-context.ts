'use client'

import { useMemo } from 'react'
import { usePrices } from 'src/app/(networks)/(evm)/_common/ui/price-provider/price-provider/use-prices'
import { isAddressFeeWhitelisted } from 'src/lib/swap/fee'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { isLaunchpadV2ChainId, WNATIVE_ADDRESS } from 'sushi/evm'
import type { UseDirectPoolTradeParams } from './types'
import { isDirectPoolPair } from './utils'

export function useDirectPoolContext(
  params: UseDirectPoolTradeParams,
  fee: number,
) {
  const address = useAccount('evm')
  const { chainId, directPool, enabled, recipient } = params
  const eligible = isDirectPoolPair(params)
  const supportedChainId =
    chainId && isLaunchpadV2ChainId(chainId) ? chainId : undefined
  const effectiveFee =
    address &&
    isAddressFeeWhitelisted(address) &&
    (!recipient || isAddressFeeWhitelisted(recipient))
      ? 0
      : fee

  const { data: prices } = usePrices({
    chainId,
    enabled: Boolean(enabled && directPool && eligible),
  })
  const nativePrice = useMemo(() => {
    if (prices && chainId) {
      return prices.getFraction(WNATIVE_ADDRESS[chainId])
    }

    return undefined
  }, [chainId, prices])

  return {
    address,
    effectiveFee,
    eligible,
    nativePrice,
    supportedChainId,
  }
}
