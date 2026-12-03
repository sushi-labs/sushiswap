import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { type ReactElement, type ReactNode, Suspense } from 'react'
import { isSushiSwapV2ChainId } from 'sushi/evm'
import { isAddress } from 'viem'
import { getCachedV2Pool } from './_lib/get-cached-v2-pool'
import Loading from './loading'

export async function generateMetadata(props: {
  params: Promise<{ chainId: string; address: string }>
}): Promise<Metadata> {
  const params = await props.params
  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (
    !isSushiSwapV2ChainId(chainId) ||
    !isAddress(address, { strict: false })
  ) {
    return {}
  }

  const pool = await getCachedV2Pool({ chainId, address })

  if (!pool) {
    return {}
  }

  return {
    title: `BUY & SELL ${pool.token0.symbol}/${pool.token1.symbol}`,
  }
}

interface PoolLayoutProps {
  children: ReactNode
  params: Promise<{ chainId: string; address: string }>
}

export default function Layout(props: PoolLayoutProps): ReactElement {
  return (
    <Suspense fallback={<Loading />}>
      <PoolLayoutContent {...props} />
    </Suspense>
  )
}

async function PoolLayoutContent(
  props: PoolLayoutProps,
): Promise<ReactElement> {
  const params = await props.params

  const { children } = props

  const { chainId: _chainId, address } = params
  const chainId = +_chainId

  if (
    !isSushiSwapV2ChainId(chainId) ||
    !isAddress(address, { strict: false })
  ) {
    return notFound()
  }

  const pool = await getCachedV2Pool({ chainId, address })

  // Rockstar C&D
  if (!pool || pool.id === '42161:0x0a4f9962e24893a4a7567e52c1ce37d5482365de') {
    return notFound()
  }

  return <>{children}</>
}
