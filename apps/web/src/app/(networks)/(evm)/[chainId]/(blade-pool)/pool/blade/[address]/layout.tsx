import { notFound } from 'next/navigation'
import type { Metadata } from 'next/types'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { getCachedBladePool, getPoolName } from 'src/lib/pool/blade'
import { isBladeChainId, isEvmAddress } from 'sushi/evm'
import { BladePoolOnchainDataProvider } from './_ui/blade-pool-onchain-data-provider'
import Loading from './loading'

export async function generateMetadata(props: {
  params: Promise<{ chainId: string; address: string }>
}): Promise<Metadata> {
  const params = await props.params
  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (!isBladeChainId(chainId) || !isEvmAddress(address)) {
    return {}
  }

  const pool = await getCachedBladePool(chainId, address)

  if (!pool) {
    return {}
  }

  const poolName = getPoolName(pool, { showStableTypes: false })

  return {
    title: `BUY & SELL ${poolName}`,
  }
}

interface BladePoolLayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string; address: string }>
}

export default function BladePoolLayout(
  props: BladePoolLayoutProps,
): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <BladePoolLayoutContent {...props} />
    </Suspense>
  )
}

async function BladePoolLayoutContent(props: BladePoolLayoutProps) {
  const params = await props.params

  const { children } = props

  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (!isBladeChainId(chainId) || !isEvmAddress(address)) {
    return notFound()
  }

  const pool = await getCachedBladePool(chainId, address)

  if (!pool) {
    return notFound()
  }

  return (
    <BladePoolOnchainDataProvider pool={pool}>
      {children}
    </BladePoolOnchainDataProvider>
  )
}
