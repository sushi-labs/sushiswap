'use client'

import { LinkInternal, Navigation } from '@sushiswap/ui'
import { SushiWithTextIcon } from '@sushiswap/ui/icons/sushi-with-text-icon'
import type { FC } from 'react'
import { GlobalSearch } from 'src/app/(networks)/_ui/global-search/global-search'
import { WagmiHeaderComponents } from 'src/lib/wagmi/components/wagmi-header-components'
import type { ChainId } from 'sushi'
import { launchpadHeaderElements } from './header-elements'

interface LaunchpadHeaderProps {
  chainId: ChainId
  chainKey: string
  networks: readonly ChainId[]
}

export const LaunchpadHeader: FC<LaunchpadHeaderProps> = ({
  chainId,
  chainKey,
  networks,
}) => {
  return (
    <div className="z-20 h-[56px] w-full">
      <div className="fixed z-20 flex w-full">
        <div className="hidden h-14 shrink-0 items-center justify-between bg-background px-1 lg:flex">
          <LinkInternal
            className="!px-2"
            href={`/${chainKey}/swap`}
            aria-label="Return to Sushi Swap"
          >
            <SushiWithTextIcon width={90} />
          </LinkInternal>
        </div>
        <Navigation
          className="!z-[unset] !border-0 !pl-0 lg:!pl-0"
          hideSushiDropdown
          leftElements={launchpadHeaderElements(chainKey)}
          rightElement={
            <>
              <GlobalSearch />
              <WagmiHeaderComponents
                networks={networks}
                selectedNetwork={chainId}
              />
            </>
          }
        />
      </div>
    </div>
  )
}
