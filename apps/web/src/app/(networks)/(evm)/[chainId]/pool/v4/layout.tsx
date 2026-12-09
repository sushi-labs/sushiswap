import { isSushiSwapV4ChainId } from '@sushiswap/graph-client/data-api'
import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'

interface LayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string }>
}

export default function Layout(props: LayoutProps): ReactElement {
  return (
    <Suspense fallback={null}>
      <LayoutContent {...props} />
    </Suspense>
  )
}

async function LayoutContent({
  children,
  params,
}: LayoutProps): Promise<ReactElement> {
  const { chainId } = await params
  if (!isSushiSwapV4ChainId(Number(chainId))) return notFound()

  return <>{children}</>
}
