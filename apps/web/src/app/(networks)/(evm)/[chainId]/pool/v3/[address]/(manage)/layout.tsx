import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { isEvmAddress, isSushiSwapV3ChainId } from 'sushi/evm'
import Loading from '../loading'

interface LayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string; address: string }>
}

export default function Layout(props: LayoutProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <LayoutContent {...props} />
    </Suspense>
  )
}

async function LayoutContent(props: LayoutProps): Promise<ReactElement> {
  const params = await props.params

  const { children } = props

  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (!isSushiSwapV3ChainId(chainId) || !isEvmAddress(address)) {
    return notFound()
  }

  return <>{children}</>
}
