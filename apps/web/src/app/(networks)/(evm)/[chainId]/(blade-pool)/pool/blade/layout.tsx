import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { isBladeChainId } from 'sushi/evm'

interface BladeLayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string }>
}

export default function BladeLayout(props: BladeLayoutProps): ReactElement {
  return (
    <Suspense fallback={null}>
      <BladeLayoutContent {...props} />
    </Suspense>
  )
}

async function BladeLayoutContent(props: BladeLayoutProps) {
  const params = await props.params

  const { children } = props

  const chainId = +params.chainId
  if (!isBladeChainId(chainId)) {
    return notFound()
  }

  return <>{children}</>
}
