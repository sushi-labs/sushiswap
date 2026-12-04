'use client'

import { classNames, LinkInternal, Navigation } from '@sushiswap/ui'
import { SushiWithTextIcon } from '@sushiswap/ui/icons/sushi-with-text-icon'
import type { FC } from 'react'
import { WagmiHeaderComponents } from 'src/lib/wagmi/components/wagmi-header-components'
import type { ChainId } from 'sushi'
import { useChainId } from 'wagmi'
import { PointsCTA } from '~evm/perps/points/_ui/points-cta'
import { SettingsDialog } from '../account-management'
import { ActiveAccountSelector } from './active-account-selector'
import { headerElements } from './header-elements'

interface HeaderProps {
  chainId?: ChainId
  networks?: readonly ChainId[]
}

export const PerpsHeader: FC<HeaderProps> = ({
  chainId: _chainId,
  networks,
}) => {
  const connectedChainId = useChainId()
  const chainId = _chainId ?? connectedChainId

  return (
    <div className="w-full h-[56px] z-20">
      <div className="fixed w-full flex z-20">
        <div
          className={classNames(
            'hidden md:flex justify-between items-center px-1 h-14 flex-shrink-0 !bg-perps-background',
          )}
        >
          <LinkInternal
            className="!px-2"
            href={'/swap'}
            aria-label="Go To Swap Home Page"
          >
            <SushiWithTextIcon variant="perps" width={90} />
          </LinkInternal>
        </div>
        <Navigation
          className="!pl-0 lg:!pl-0 !z-[unset] !bg-perps-background !border-0"
          hideSushiDropdown
          leftElements={headerElements()}
          rightElement={
            <>
              <PointsCTA />
              <WagmiHeaderComponents
                networks={networks}
                selectedNetwork={chainId}
                hideNetworkSelector={true}
                isPerps={true}
              />
              <ActiveAccountSelector />
              <SettingsDialog />
            </>
          }
        />
      </div>
    </div>
  )
}
