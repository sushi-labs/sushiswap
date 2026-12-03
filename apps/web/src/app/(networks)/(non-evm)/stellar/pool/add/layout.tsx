import { Container } from '@sushiswap/ui'
import type { Metadata } from 'next'
import { BackButton } from 'src/app/(networks)/_ui/back-button'

export const metadata: Metadata = {
  title: 'Create Pool 💦',
}

export default function CreatePoolLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <Container maxWidth="7xl" className="px-4 pt-6">
        <div className="flex flex-col gap-4">
          <div>
            <BackButton />
          </div>
          <div className="mb-2 flex flex-col gap-1">
            <h1 className="text-3xl font-medium md:text-4xl">Add Liquidity</h1>
            <p className="text-muted-foreground md:text-lg">
              Create a new pool or add liquidity to an existing pool on Stellar.
            </p>
          </div>
        </div>
      </Container>
      <section className="flex flex-col flex-1">
        <Container maxWidth="7xl" className="px-4 pb-10 pt-5 md:pt-10">
          {children}
        </Container>
      </section>
    </>
  )
}
