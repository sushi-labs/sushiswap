import { isTerminalChainId } from '@sushiswap/graph-client/data-api'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { Holdings } from './holdings'
import { WalletPrompt } from './wallet-prompt'

async function Wallet({ params }: { params: Promise<{ chainId: string }> }) {
  const chainId = Number((await params).chainId)
  if (!isTerminalChainId(chainId)) return notFound()

  return <Holdings chainId={chainId} />
}
export default function Portfolio({
  params,
}: {
  params: Promise<{ chainId: string }>
}) {
  return (
    <Suspense fallback={<WalletPrompt />}>
      <Wallet params={params} />
    </Suspense>
  )
}
