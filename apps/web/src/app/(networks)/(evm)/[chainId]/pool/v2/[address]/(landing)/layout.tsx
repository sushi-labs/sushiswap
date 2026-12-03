import { Container } from '@sushiswap/ui'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { type EvmChainId, isSushiSwapV2ChainId } from 'sushi/evm'
import { isAddress } from 'viem'
import { PoolHeader } from '~evm/[chainId]/pool/_ui/pool-header'
import { getCachedV2Pool } from '../_lib/get-cached-v2-pool'

interface PoolLayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string; address: string }>
}

export default function Layout({
  children,
  params,
}: PoolLayoutProps): ReactElement {
  return (
    <>
      <Container maxWidth="7xl" className="pt-6 md:pt-10 px-4">
        <Suspense fallback={null}>
          <PoolLayoutHeader params={params} />
        </Suspense>
      </Container>
      <section className="flex flex-col flex-1">
        <Container maxWidth="7xl" className="px-4 py-10">
          {children}
        </Container>
      </section>
    </>
  )
}

async function PoolLayoutHeader({
  params,
}: Pick<PoolLayoutProps, 'params'>): Promise<ReactElement> {
  const { chainId: _chainId, address } = await params
  const chainId = +_chainId as EvmChainId

  if (
    !isSushiSwapV2ChainId(chainId) ||
    !isAddress(address, { strict: false })
  ) {
    return notFound()
  }

  const pool = (await getCachedV2Pool({ chainId, address }))!

  const headersList = await headers()
  const referer = headersList.get('referer')

  return (
    <PoolHeader
      backUrl={referer?.includes('/pool') ? referer?.toString() : undefined}
      address={pool.address}
      pool={pool}
      apy={{ rewards: pool?.incentiveApr, fees: pool?.feeApr1d }}
      showAddLiquidityButton
    />
  )
}
