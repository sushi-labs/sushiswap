import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'

import { isSushiSwapV2ChainId } from 'sushi/evm'
import { isAddress } from 'viem'
import { getCachedV2Pool } from '../_lib/get-cached-v2-pool'
import Loading from '../loading'
import { PoolPageV2 } from './_ui/pool-page-v2'

interface PoolPageProps {
  params: Promise<{ chainId: string; address: string }>
}

export default function PoolPage({ params }: PoolPageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <PoolPageContent params={params} />
    </Suspense>
  )
}

async function PoolPageContent(props: PoolPageProps): Promise<ReactElement> {
  const params = await props.params
  const { chainId: _chainId, address } = params

  const chainId = +_chainId

  if (
    !isSushiSwapV2ChainId(chainId) ||
    !isAddress(address, { strict: false })
  ) {
    return notFound()
  }

  const pool = (await getCachedV2Pool({ chainId, address }))!

  return <PoolPageV2 pool={pool} />
}
