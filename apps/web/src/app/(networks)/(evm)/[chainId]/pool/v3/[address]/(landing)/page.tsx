import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'

import { isEvmAddress, isSushiSwapV3ChainId } from 'sushi/evm'
import { getCachedV3Pool } from '../_lib/get-cached-v3-pool'
import Loading from '../loading'
import { PoolPageV3 } from './_ui/pool-page-v3'

interface PageProps {
  params: Promise<{ chainId: string; address: string }>
}

export default function PoolPage(props: PageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <PoolPageContent {...props} />
    </Suspense>
  )
}

async function PoolPageContent(props: PageProps): Promise<ReactElement> {
  const params = await props.params
  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (!isSushiSwapV3ChainId(chainId) || !isEvmAddress(address)) {
    return notFound()
  }

  const pool = (await getCachedV3Pool({ chainId, address }))!

  return <PoolPageV3 pool={pool} />
}
