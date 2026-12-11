import {
  isTerminalChainId,
  TerminalChainIds,
} from '@sushiswap/graph-client/data-api'
import { Container } from '@sushiswap/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getEvmChainById } from 'sushi/evm'
import { getStaticChainParams } from '~evm/[chainId]/get-static-chain-params'
import { TerminalWalletProvider } from './_lib/terminal-wallet-provider'
import { TerminalHeader } from './_ui/terminal-header'

export const metadata: Metadata = {
  title: 'Terminal',
  description: 'Discover and trade pools in real time.',
}

export function generateStaticParams() {
  return getStaticChainParams(TerminalChainIds)
}

export default async function TerminalLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ chainId: string }>
}) {
  const chainId = Number((await params).chainId)
  if (!isTerminalChainId(chainId)) return notFound()

  return (
    <TerminalWalletProvider chainId={chainId}>
      <TerminalHeader
        chainId={chainId}
        networks={TerminalChainIds}
        root={`/${getEvmChainById(chainId).key}/terminal`}
      />
      <main className="flex flex-1 flex-col">
        <Container
          maxWidth="screen-3xl"
          className="flex flex-col gap-6 px-4 pb-10 pt-4 lg:px-6"
        >
          {children}
        </Container>
      </main>
    </TerminalWalletProvider>
  )
}
