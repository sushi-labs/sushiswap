import { notFound } from 'next/navigation'
import { type ReactElement, Suspense } from 'react'
import { getCachedBladePool } from 'src/lib/pool/blade'
import { isBladeChainId, isEvmAddress } from 'sushi/evm'
import { BladePoolPosition } from '~evm/[chainId]/(blade-pool)/pool/blade/[address]/(manage)/_ui/blade-pool-position'
import { BladePoolPositionProvider } from '~evm/[chainId]/(blade-pool)/pool/blade/[address]/(manage)/_ui/blade-pool-position-provider'
import Loading from '../../loading'
import { ManageBladeLiquidityCard } from '../_ui/manage-blade-liquidity-card'

interface ManageBladePoolPageProps {
  params: Promise<{ chainId: string; address: string }>
}

export default function ManageBladePoolPage(
  props: ManageBladePoolPageProps,
): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <ManageBladePoolPageContent {...props} />
    </Suspense>
  )
}

async function ManageBladePoolPageContent(props: ManageBladePoolPageProps) {
  const params = await props.params
  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (!isBladeChainId(chainId) || !isEvmAddress(address)) {
    return notFound()
  }

  const pool = await getCachedBladePool(chainId, address)

  return (
    <BladePoolPositionProvider pool={pool}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <ManageBladeLiquidityCard pool={pool} tab="remove" />
        </div>
        <div className="flex flex-col">
          <BladePoolPosition pool={pool} />
        </div>
      </div>
    </BladePoolPositionProvider>
  )
}
