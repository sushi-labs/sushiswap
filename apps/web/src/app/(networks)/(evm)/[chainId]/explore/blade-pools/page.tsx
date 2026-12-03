import { getBladePools } from '@sushiswap/graph-client/data-api'
import { Container } from '@sushiswap/ui'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { type BladeChainId, EvmChainId, isBladeChainId } from 'sushi/evm'
import { BladeSunsetNotice } from '~evm/[chainId]/_ui/blade-sunset-notice'
import { BladeFeaturedPoolBanner } from '../_ui/blade-featured-pool-banner'
import { BladePoolsTable } from './_ui/blade-pool-table'

/**
 * These pools have been created but won't have any liquidity yet.
 */
const EXCLUDED_POOLS: Partial<Record<BladeChainId, string[]>> = {
  [EvmChainId.KATANA]: ['0x2e32c76b4f50698f96fdd8ff4af0bd5d45f9399d'],
}

interface BladePoolsPageProps {
  params: Promise<{ chainId: string }>
}

export default function BladePoolsPage(
  props: BladePoolsPageProps,
): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <BladePoolsPageContent {...props} />
    </Suspense>
  )
}

async function BladePoolsPageContent(props: BladePoolsPageProps) {
  const params = await props.params
  const chainId = +params.chainId

  if (!isBladeChainId(chainId)) {
    return notFound()
  }

  const pools = await getBladePools({ chainId })
  const bladeAbis: (typeof pools)[number]['abi'][] = [
    'BladeVerifiedExchange',
    'BladeApproximateExchange',
  ]
  const activePools = pools.filter(
    (pool) => !EXCLUDED_POOLS[chainId]?.includes(pool.address.toLowerCase()),
  )
  const bladePools = activePools.filter((pool) => bladeAbis.includes(pool.abi))
  // if there are any Blade pools, only display them, otherwise display Clipper pools
  // exception for Ethereum: always display all pools
  const poolsToDisplay =
    chainId === EvmChainId.ETHEREUM
      ? activePools
      : bladePools.length > 0
        ? bladePools
        : activePools

  const featuredPool =
    poolsToDisplay.length > 0
      ? poolsToDisplay.reduce((prev, current) =>
          current.liquidityUSD > prev.liquidityUSD ? current : prev,
        )
      : null

  return (
    <Container maxWidth="7xl" className="space-y-6 px-4">
      <BladeSunsetNotice chainId={chainId} />
      {featuredPool && <BladeFeaturedPoolBanner pool={featuredPool} />}
      <BladePoolsTable pools={poolsToDisplay} />
    </Container>
  )
}
