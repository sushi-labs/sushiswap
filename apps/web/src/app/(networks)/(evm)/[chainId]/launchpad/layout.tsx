import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { NetworkPageStylesProvider } from 'src/lib/ui/network-page-styles'
import {
  getEvmChainById,
  isLaunchpadV2ChainId,
  LAUNCHPAD_V2_SUPPORTED_CHAIN_IDS,
} from 'sushi/evm'
import { getStaticChainParams } from '~evm/[chainId]/get-static-chain-params'
import { LaunchpadHeader } from './_ui/header/launchpad-header'

export const metadata: Metadata = {
  title: 'Launchpad',
  description:
    'Create and discover tokens with permanently locked Sushi liquidity.',
}

export function generateStaticParams() {
  return getStaticChainParams(LAUNCHPAD_V2_SUPPORTED_CHAIN_IDS)
}

export default async function LaunchpadLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ chainId: string }>
}) {
  const chainId = Number((await params).chainId)

  if (!isLaunchpadV2ChainId(chainId)) return notFound()

  const chainKey = getEvmChainById(chainId).key

  return (
    <NetworkPageStylesProvider enabled={false}>
      <Suspense fallback={<div className="h-[56px] w-full" />}>
        <LaunchpadHeader
          chainId={chainId}
          chainKey={chainKey}
          networks={LAUNCHPAD_V2_SUPPORTED_CHAIN_IDS}
        />
      </Suspense>
      <div className="relative min-h-[calc(100vh-56px)] overflow-x-hidden bg-background text-primary">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden">
          <div className="absolute left-[5%] top-0 h-72 w-72 rounded-full bg-pink/[0.08] blur-3xl" />
          <div className="absolute right-[8%] top-16 h-80 w-80 rounded-full bg-pink-500/[0.06] blur-3xl" />
        </div>
        <main className="relative flex flex-1 flex-col">{children}</main>
      </div>
    </NetworkPageStylesProvider>
  )
}
