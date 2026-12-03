import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'
import { PoolsFiltersProvider } from 'src/app/(networks)/_ui/pools-filters-provider'
import { isEvmAddress, isSushiSwapV3ChainId } from 'sushi/evm'
import { getCachedV3Pool } from '../../_lib/get-cached-v3-pool'
import Loading from '../../loading'
import { ManageV3PoolPositionsTable } from './table'

interface PageProps {
  params: Promise<{ chainId: string; address: string }>
}

export default function ManageV3PoolPage(props: PageProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <ManageV3PoolPageContent {...props} />
    </Suspense>
  )
}

async function ManageV3PoolPageContent(
  props: PageProps,
): Promise<ReactElement> {
  const params = await props.params
  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (!isSushiSwapV3ChainId(chainId) || !isEvmAddress(address)) {
    return notFound()
  }

  const pool = (await getCachedV3Pool({ chainId, address }))!

  return (
    <PoolsFiltersProvider>
      <ManageV3PoolPositionsTable pool={pool} />
    </PoolsFiltersProvider>
  )
}
