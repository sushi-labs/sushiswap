'use client'

import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { getNetworkKey } from 'src/lib/network'
import {
  COW_LIMIT_CHAIN_IDS,
  type CowLimitChainId,
} from 'src/lib/swap/cow/chains'
import type { SwapTokenSelectorProps } from 'src/lib/swap/swap-token-selector-context'
import { TokenSelector } from 'src/lib/wagmi/components/token-selector/token-selector'
import {
  getDefaultCurrency,
  getQuoteCurrency,
  getTokenAsString,
} from '../../_ui/derivedstate-swap-helpers'
import { useDerivedStateSimpleSwap } from '../../swap/_ui/derivedstate-simple-swap-provider'

export function CowLimitTokenSelector({
  side,
  children,
}: SwapTokenSelectorProps): ReactElement {
  const router = useRouter()
  const {
    state: { chainId, token0, token1 },
    mutate: { setToken0, setToken1 },
  } = useDerivedStateSimpleSwap<CowLimitChainId>()
  const [network, setNetwork] = useState(chainId)
  const isSell = side === 'INPUT'
  const selected = isSell ? token0 : token1

  function selectToken(currency: CurrencyFor<CowLimitChainId>): void {
    if (currency.chainId !== network) return

    if (network === chainId) {
      const setToken = isSell ? setToken0 : setToken1
      setToken(currency)
      return
    }

    const token = getTokenAsString(network, currency)
    const defaultSell = getDefaultCurrency(network)
    const defaultBuy = getQuoteCurrency(network)
    const params = new URLSearchParams({
      [isSell ? 'token0' : 'token1']: token,
    })

    // Swap the destination defaults if the chosen token would fill both sides.
    const otherDefault = isSell ? defaultBuy : defaultSell
    if (token.toLowerCase() === otherDefault.toLowerCase()) {
      params.set(
        isSell ? 'token1' : 'token0',
        isSell ? defaultSell : defaultBuy,
      )
    }

    router.push(`/${getNetworkKey(network)}/limit?${params}`, {
      scroll: false,
    })
  }

  return (
    <TokenSelector
      chainId={network}
      selected={network === chainId ? selected : undefined}
      onSelect={selectToken}
      networks={COW_LIMIT_CHAIN_IDS}
      networkSelectorLayout="bar"
      selectedNetwork={network}
      onNetworkSelect={setNetwork}
      onOpenChange={(open) => {
        if (open) setNetwork(chainId)
      }}
    >
      {children}
    </TokenSelector>
  )
}
