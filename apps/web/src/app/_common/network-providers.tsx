import { BaseProviders } from '@sushiswap/ui'
import { type ReactNode, Suspense } from 'react'
import { OnramperProvider } from 'src/lib/onramper/components/onramper-provider'
import { NetworkPageStylesProvider } from 'src/lib/ui/network-page-styles'
import { QueryClientProvider } from 'src/providers/query-client-provider'
import { WalletProvider } from 'src/providers/wallet-provider'
import { NewAppVersionDialog } from './app-version/new-app-version-dialog'

export function NetworkProviders({ children }: { children: ReactNode }) {
  return (
    <NetworkPageStylesProvider>
      <BaseProviders>
        <QueryClientProvider>
          <Suspense fallback={null}>
            <NewAppVersionDialog />
          </Suspense>
          <WalletProvider>
            <OnramperProvider>{children}</OnramperProvider>
          </WalletProvider>
        </QueryClientProvider>
      </BaseProviders>
    </NetworkPageStylesProvider>
  )
}
