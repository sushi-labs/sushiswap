'use client'

import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import { LinkInternal, Navigation } from '@sushiswap/ui'
import { SushiWithTextIcon } from '@sushiswap/ui/icons/sushi-with-text-icon'
import type { ReactElement } from 'react'
import { WagmiHeaderComponents } from 'src/lib/wagmi/components/wagmi-header-components'
import { getEvmChainById } from 'sushi/evm'
import { terminalHeaderElements } from './terminal-header-elements'
import { TerminalSearch } from './terminal-search'

/** The terminal's own header, like launchpad's: product links instead of the app nav. */
export function TerminalHeader({
  chainId,
  networks,
  root,
}: {
  chainId: TerminalChainId
  networks: readonly TerminalChainId[]
  root: string
}): ReactElement {
  const homeHref = `/${getEvmChainById(chainId).key}/swap`
  return (
    <div className="z-20 h-[56px] w-full">
      <div className="fixed z-20 flex w-full border-b border-accent bg-background">
        <div className="hidden h-14 shrink-0 items-center justify-between px-1 lg:flex">
          <LinkInternal
            className="!px-2"
            href={homeHref}
            aria-label="Return to Sushi Swap"
          >
            <SushiWithTextIcon width={90} />
          </LinkInternal>
        </div>
        <Navigation
          className="!z-[unset] !border-0 !bg-background !pl-0 lg:!pl-0"
          hideSushiDropdown
          leftElements={terminalHeaderElements({ homeHref, root })}
          rightElement={
            <div className="flex items-center gap-2">
              <TerminalSearch
                root={root}
                className="hidden w-[231px] lg:block"
              />
              <WagmiHeaderComponents
                networks={networks}
                selectedNetwork={chainId}
              />
            </div>
          }
        />
      </div>
    </div>
  )
}
