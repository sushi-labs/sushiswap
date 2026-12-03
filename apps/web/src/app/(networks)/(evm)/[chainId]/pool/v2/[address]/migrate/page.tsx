import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'
import { isSushiSwapV2ChainId } from 'sushi/evm'
import { isAddress } from 'viem'
import { ConcentratedLiquidityProvider } from '../../../../_ui/concentrated-liquidity-provider'
import { PoolPositionProvider } from '../_common/ui/pool-position-provider'
import { getCachedV2Pool } from '../_lib/get-cached-v2-pool'
import Loading from '../loading'
import { MigrateTab } from './_common/ui/migrate-tab'

interface PoolPageProps {
  params: Promise<{ chainId: string; address: string }>
}

export default function MigrateV2PoolPage({
  params,
}: PoolPageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <MigrateV2PoolPageContent params={params} />
    </Suspense>
  )
}

async function MigrateV2PoolPageContent(
  props: PoolPageProps,
): Promise<ReactElement> {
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

  return (
    <div className="flex flex-col gap-6">
      <PoolPositionProvider pool={pool}>
        <ConcentratedLiquidityProvider>
          <MigrateTab pool={pool} />
        </ConcentratedLiquidityProvider>
      </PoolPositionProvider>
    </div>
  )
}
