'use client'

import { Module, Partners, SpotProvider } from '@orbs-network/spot-react'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import { useWalletClient } from 'wagmi'
import { useDerivedStateSimpleSwap } from '../../swap/_ui/derivedstate-simple-swap-provider'
import { TwapOrdersDialogTriggerButton } from '../_ui/twap-orders-dialog'

export default function LegacyOrders(): React.JSX.Element {
  const {
    state: { chainId },
  } = useDerivedStateSimpleSwap()
  const address = useAccount('evm')
  const { data: wallet } = useWalletClient({ chainId })

  return (
    <SpotProvider
      partner={Partners.Sushiswap}
      module={Module.LIMIT}
      priceProtection={0}
      minChunkSizeUsd={0}
      typedInputAmount=""
      marketReferencePrice={{ isLoading: false, noLiquidity: false }}
      chainId={chainId}
      account={address}
      provider={wallet?.transport}
    >
      <TwapOrdersDialogTriggerButton />
    </SpotProvider>
  )
}
