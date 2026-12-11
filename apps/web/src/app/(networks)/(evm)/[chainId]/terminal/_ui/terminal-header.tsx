'use client'

import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import { Button, LinkInternal, Navigation } from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { SushiWithTextIcon } from '@sushiswap/ui/icons/sushi-with-text-icon'
import { ChevronDown } from 'lucide-react'
import { type ReactElement, Suspense } from 'react'
import { NetworkSelector } from 'src/lib/wagmi/components/network-selector'
import { getEvmChainById } from 'sushi/evm'
import { useTerminalWallet } from '../_lib/terminal-wallet-provider'
import { TerminalConnectButton } from './terminal-connect-button'
import { terminalHeaderElements } from './terminal-header-elements'
import { TerminalSearch } from './terminal-search'
import { TerminalWalletPortfolio } from './terminal-wallet-portfolio'

function TerminalWalletControls({
  chainId,
  root,
}: {
  chainId: TerminalChainId
  root: string
}): ReactElement {
  const { address, disconnect, openDeposit } = useTerminalWallet()
  if (!address) return <TerminalConnectButton />

  return (
    <>
      <Button size="sm" onClick={openDeposit}>
        Deposit
      </Button>
      <TerminalWalletPortfolio
        key={`${chainId}:${address}`}
        chainId={chainId}
        root={root}
        address={address}
        onDeposit={openDeposit}
        onDisconnect={disconnect}
      />
    </>
  )
}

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
              <Suspense>
                <NetworkSelector
                  networks={networks}
                  selected={chainId}
                  onSelect={(_chainId, close) => close()}
                >
                  <Button
                    size="sm"
                    variant="secondary"
                    testId="network-selector"
                    aria-label={getEvmChainById(chainId).name}
                  >
                    <NetworkIcon chainId={chainId} width={20} height={20} />
                    <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                </NetworkSelector>
              </Suspense>
              <TerminalWalletControls chainId={chainId} root={root} />
            </div>
          }
        />
      </div>
    </div>
  )
}
