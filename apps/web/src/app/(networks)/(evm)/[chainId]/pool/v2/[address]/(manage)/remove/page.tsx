import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'
import { isEvmAddress, isSushiSwapV2ChainId } from 'sushi/evm'
import { PoolPositionProvider } from '../../_common/ui/pool-position-provider'
import { getCachedV2Pool } from '../../_lib/get-cached-v2-pool'
import Loading from '../../loading'
import { ManageV2LiquidityCard } from '../_common/ui/manage-v2-liquidity-card'
import { PoolPosition } from '../_common/ui/pool-position'

interface PoolPageProps {
  params: Promise<{ chainId: string; address: string }>
}

export default function ManageV2PoolPage({
  params,
}: PoolPageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <ManageV2PoolPageContent params={params} />
    </Suspense>
  )
}

async function ManageV2PoolPageContent(
  props: PoolPageProps,
): Promise<ReactElement> {
  const params = await props.params
  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (!isSushiSwapV2ChainId(chainId) || !isEvmAddress(address)) {
    return notFound()
  }

  const pool = (await getCachedV2Pool({ chainId, address }))!

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1fr_45%] gap-6">
      <div>
        <ManageV2LiquidityCard pool={pool} tab="remove" />
      </div>
      <div className="flex flex-col gap-6">
        <PoolPositionProvider pool={pool}>
          <PoolPosition />
        </PoolPositionProvider>
      </div>
    </div>
  )
}
