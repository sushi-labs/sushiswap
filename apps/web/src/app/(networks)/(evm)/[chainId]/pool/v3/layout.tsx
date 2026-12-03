import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { EvmChainId, isSushiSwapV3ChainId } from 'sushi/evm'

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

async function LayoutContent(props: LayoutProps): Promise<ReactElement> {
  const params = await props.params

  const { children } = props

  const chainId = +params.chainId
  if (!isSushiSwapV3ChainId(chainId)) {
    return notFound()
  }

  return <>{children}</>
}
