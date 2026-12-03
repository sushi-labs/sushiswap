import { Container, LinkInternal } from '@sushiswap/ui'
import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { getEvmChainById, isBladeChainId } from 'sushi/evm'

interface BladePoolLandingLayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string; address: string }>
}

export default function BladePoolLandingLayout({
  children,
  params,
}: BladePoolLandingLayoutProps): ReactElement {
  return (
    <section className="flex flex-1 flex-col">
      <div className="h-full border-accent border-t bg-gray-50 py-10 dark:bg-white/[0.02]">
        <Container maxWidth="7xl" className="px-4 pb-10">
          <Suspense fallback={null}>
            <BladePoolBackLink params={params} />
          </Suspense>
        </Container>
        {children}
      </div>
    </section>
  )
}

async function BladePoolBackLink({
  params,
}: Pick<BladePoolLandingLayoutProps, 'params'>): Promise<ReactElement> {
  const chainId = Number((await params).chainId)
  if (!isBladeChainId(chainId)) {
    return notFound()
  }

  return (
    <LinkInternal
      href={`/${getEvmChainById(chainId).key}/explore/blade-pools`}
      className="text-pink text-sm hover:underline"
    >
      ← Back
    </LinkInternal>
  )
}
