import type { ReactElement, ReactNode } from 'react'
import { NetworkProviders } from 'src/app/_common/network-providers'
import { SanctionedAddressDialog } from 'src/lib/wagmi/components/sanctioned-address-dialog'
import { Providers as EvmProviders } from '~evm/providers'
import { LandingFooter } from './components/landing-footer'
import { Header } from './header'

export default function LandingLayout({
  children,
}: {
  children: ReactNode
}): ReactElement {
  return (
    <NetworkProviders>
      <EvmProviders>
        <SanctionedAddressDialog />
        <header className="h-14 shrink-0 max-xs:[&_button]:!px-2">
          <Header />
        </header>
        {children}
        <LandingFooter />
      </EvmProviders>
    </NetworkProviders>
  )
}
