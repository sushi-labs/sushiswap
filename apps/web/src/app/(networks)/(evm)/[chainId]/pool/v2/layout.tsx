import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { isSushiSwapV2ChainId } from 'sushi/evm'

interface V2LayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string }>
}

export default function Layout(props: V2LayoutProps): ReactElement {
  return (
    <Suspense fallback={null}>
      <V2LayoutContent {...props} />
    </Suspense>
  )
}

async function V2LayoutContent(props: V2LayoutProps): Promise<ReactElement> {
  const params = await props.params

  const { children } = props

  const chainId = +params.chainId

  if (!isSushiSwapV2ChainId(chainId)) {
    return notFound()
  }

  return <>{children}</>
}
