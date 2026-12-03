import { Container } from '@sushiswap/ui'
import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { getCachedBladePool } from 'src/lib/pool/blade'
import { getEvmChainById, isBladeChainId, isEvmAddress } from 'sushi/evm'
import { BladeSunsetNotice } from '~evm/[chainId]/_ui/blade-sunset-notice'
import Loading from '../loading'
import { BladePoolLiquidityHeader } from './_ui/blade-pool-liquidity-header'

interface ManageBladePoolLayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string; address: string }>
}

export default function ManageBladePoolLayout(
  props: ManageBladePoolLayoutProps,
): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <ManageBladePoolLayoutContent {...props} />
    </Suspense>
  )
}

async function ManageBladePoolLayoutContent(props: ManageBladePoolLayoutProps) {
  const params = await props.params

  const { children } = props

  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (!isBladeChainId(chainId) || !isEvmAddress(address)) {
    return notFound()
  }

  const pool = await getCachedBladePool(chainId, address)

  return (
    <>
      <Container maxWidth="5xl" className="pt-10 px-4">
        <BladePoolLiquidityHeader
          backUrl={`/${getEvmChainById(chainId).key}/pool/blade/${address}`}
          address={pool.address}
          pool={pool}
        />
      </Container>
      <section className="flex flex-col flex-1 mt-4">
        <div className="bg-gray-50 dark:bg-white/[0.02] border-t border-accent py-10 h-full">
          <Container maxWidth="5xl" className="px-4">
            <BladeSunsetNotice className="mb-6" includeCtaBtn={false} />
            {children}
          </Container>
        </div>
      </section>
    </>
  )
}
