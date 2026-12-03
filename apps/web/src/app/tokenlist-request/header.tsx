'use client'

import { useIsMounted } from '@sushiswap/hooks'
import type { FC } from 'react'
import { SUPPORTED_CHAIN_IDS } from 'src/config'
import { WagmiHeaderComponents } from 'src/lib/wagmi/components/wagmi-header-components'
import { ChainId } from 'sushi'
import { useChainId } from 'wagmi'
import { headerElements } from '../_common/header-elements'
import { Navigation } from '../_common/navigation'

export const Header: FC = () => {
  const isMounted = useIsMounted()
  const chainId = useChainId()
  const selectedNetwork = isMounted ? chainId : ChainId.ETHEREUM

  return (
    <div className="w-full h-[56px] z-20">
      <div className="fixed w-full flex z-20">
        <Navigation
          leftElements={headerElements({ chainId: selectedNetwork })}
          rightElement={
            <WagmiHeaderComponents
              networks={SUPPORTED_CHAIN_IDS}
              selectedNetwork={isMounted ? undefined : selectedNetwork}
            />
          }
        />
      </div>
    </div>
  )
}
