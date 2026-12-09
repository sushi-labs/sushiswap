'use client'

import type { RawV4Pool } from '@sushiswap/graph-client/data-api'
import { useSearchParams } from 'next/navigation'
import type { ReactElement } from 'react'
import { getPoolHref } from 'src/lib/pool/pool-href'
import { getEvmChainById } from 'sushi/evm'
import type { Hex } from 'viem'
import { PoolHeader } from '~evm/[chainId]/pool/_ui/pool-header'

export function V4ManagePoolHeader({
  pool,
  poolId,
}: {
  pool: RawV4Pool
  poolId: Hex
}): ReactElement {
  const searchParams = useSearchParams()
  const backUrl =
    searchParams.get('from') === 'positions'
      ? `/${getEvmChainById(pool.chainId).key}/pool?tab=v4`
      : getPoolHref(pool)

  return (
    <PoolHeader
      address={poolId}
      pool={pool}
      backUrl={backUrl}
      apy={{ fees: pool.feeApr1d, rewards: pool.incentiveApr }}
    />
  )
}
