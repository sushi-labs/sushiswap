import { notFound } from 'next/navigation'
import type { Metadata } from 'next/types'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { isEvmAddress, isSushiSwapV3ChainId } from 'sushi/evm'
import { getCachedV3Pool } from './_lib/get-cached-v3-pool'
import Loading from './loading'

export async function generateMetadata(props: {
  params: Promise<{ chainId: string; address: string }>
}): Promise<Metadata> {
  const params = await props.params
  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (!isSushiSwapV3ChainId(chainId) || !isEvmAddress(address)) {
    return {}
  }

  const pool = await getCachedV3Pool({ chainId, address })

  if (!pool) {
    return {}
  }

  return {
    title: `BUY & SELL ${pool.token0.symbol}/${pool.token1.symbol}`,
  }
}

interface LayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string; address: string }>
}

export default function Layout(props: LayoutProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <LayoutContent {...props} />
    </Suspense>
  )
}

async function LayoutContent(props: LayoutProps): Promise<ReactElement> {
  const params = await props.params

  const { children } = props

  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (!isSushiSwapV3ChainId(chainId) || !isEvmAddress(address)) {
    return notFound()
  }

  const pool = await getCachedV3Pool({ chainId, address })

  if (!pool) {
    return notFound()
  }

  return <>{children}</>
}
