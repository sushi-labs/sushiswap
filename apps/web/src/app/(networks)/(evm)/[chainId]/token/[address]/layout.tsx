import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { isTokenExplorerChainId, TOKEN_EXPLORER_NETWORKS } from 'src/config'
import { Header } from '../../header'
import { Providers } from './providers'

interface TokenLayoutProps {
  children: React.ReactNode
  params: Promise<{ chainId: string }>
}

export default function TokenLayout(props: TokenLayoutProps) {
  return (
    <Suspense fallback={null}>
      <TokenLayoutContent {...props} />
    </Suspense>
  )
}

async function TokenLayoutContent(props: TokenLayoutProps) {
  const params = await props.params

  const { children } = props

  const chainId = +params.chainId
  if (!isTokenExplorerChainId(chainId)) {
    return notFound()
  }

  return (
    <Providers>
      <Header chainId={chainId} networks={TOKEN_EXPLORER_NETWORKS} />
      <main className="flex flex-col flex-1">{children}</main>
    </Providers>
  )
}
