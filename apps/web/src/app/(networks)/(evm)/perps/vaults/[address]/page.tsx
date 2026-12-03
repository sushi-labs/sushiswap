import { vaultDetails } from '@nktkas/hyperliquid/api/info'
import { Container } from '@sushiswap/ui'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { hlHttpTransport } from 'src/lib/perps'
import { type EvmAddress, isEvmAddress } from 'sushi/evm'
import { GeoBlockedMessage } from '~evm/perps/_ui/_common'
import { VaultPage } from './_ui/vault-page'
import { VaultTablesProvider } from './_ui/vault-tables'

interface PerpVaultViewPageProps {
  params: Promise<{ address: EvmAddress }>
}

export default function PerpVaultViewPage(
  props: PerpVaultViewPageProps,
): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <PerpVaultViewPageContent {...props} />
    </Suspense>
  )
}

async function PerpVaultViewPageContent({ params }: PerpVaultViewPageProps) {
  const { address } = await params

  if (!isEvmAddress(address)) {
    redirect('/perps/vaults')
  }

  const vaultData = await vaultDetails(
    {
      transport: hlHttpTransport,
    },
    {
      vaultAddress: address,
    },
  )

  if (!vaultData) {
    redirect('/perps/vaults')
  }

  return (
    <div className="overflow-x-hidden min-h-[calc(100vh-56px)] bg-perps-background">
      <GeoBlockedMessage />
      <Container maxWidth="7xl" className="px-2 pb-4 pt-6 md:px-4 md:pt-12">
        <VaultTablesProvider>
          <VaultPage vaultAddress={address} />
        </VaultTablesProvider>
      </Container>
    </div>
  )
}
