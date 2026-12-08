import { UIAppearanceProvider } from '@sushiswap/ui'
import { Suspense } from 'react'
import { NetworkPageStylesProvider } from 'src/lib/ui/network-page-styles'
import { EvmChainId } from 'sushi/evm'
import { PerpsFooter, PerpsHeader } from './_ui/_common'
import { Providers } from './providers'

export default async function PerpsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={null}>
      <NetworkPageStylesProvider enabled={false}>
        <UIAppearanceProvider appearance="perps">
          <div className="contents" data-ui-appearance="perps">
            <Providers>
              <PerpsHeader chainId={EvmChainId.ARBITRUM} />
              {children}
              <PerpsFooter />
            </Providers>
          </div>
        </UIAppearanceProvider>
      </NetworkPageStylesProvider>
    </Suspense>
  )
}
