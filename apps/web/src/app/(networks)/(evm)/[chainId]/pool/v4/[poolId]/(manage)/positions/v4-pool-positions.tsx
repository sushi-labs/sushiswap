'use client'

import { PlusIcon } from '@heroicons/react/20/solid'
import type { RawV4Pool } from '@sushiswap/graph-client/data-api'
import { Button, LinkInternal, Switch } from '@sushiswap/ui'
import { type ReactElement, useState } from 'react'
import { getPoolHref } from 'src/lib/pool/pool-href'
import { useWalletConnection } from 'src/lib/wallet'
import type { Hex } from 'viem'
import { useConnection } from 'wagmi'
import { V4ConcentratedPositionsTable } from '~evm/[chainId]/pool/_ui/concentrated-positions-table/v4-concentrated-positions-table'

export function V4PoolPositions({
  rawPool,
  poolId,
}: {
  rawPool: RawV4Pool
  poolId: Hex
}): ReactElement {
  const { address } = useConnection()
  const { isRestoring, isPending } = useWalletConnection('evm')
  const [hideClosed, setHideClosed] = useState(true)
  const poolHref = getPoolHref(rawPool)

  return (
    <V4ConcentratedPositionsTable
      chainId={rawPool.chainId}
      account={address}
      poolId={poolId}
      hideClosedPositions={hideClosed}
      isRestoringWallet={isRestoring || isPending}
      title={
        <h1 className="text-3xl font-medium md:text-4xl">Your Positions</h1>
      }
      actions={
        <>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <label htmlFor="v4-hide-closed-positions">Hide closed</label>
            <Switch
              id="v4-hide-closed-positions"
              checked={hideClosed}
              onCheckedChange={setHideClosed}
            />
          </div>
          <Button asChild icon={PlusIcon} size="sm">
            <LinkInternal href={`${poolHref}/create`}>
              Create Position
            </LinkInternal>
          </Button>
        </>
      }
    />
  )
}
