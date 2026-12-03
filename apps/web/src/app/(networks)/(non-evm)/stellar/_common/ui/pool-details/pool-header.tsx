'use client'

import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid'
import {
  Currency,
  LinkExternal,
  SkeletonCircle,
  SkeletonText,
} from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { BackButton } from 'src/app/(networks)/_ui/back-button'
import type { StellarContractAddress, StellarToken } from 'sushi/stellar'
import type { PoolInfo } from '~stellar/_common/lib/types/pool.type'
import { formatAddress, formatFee } from '~stellar/_common/lib/utils/format'
import { usePoolInfo } from '../../lib/hooks/pool/use-pool-info'
import { getStellarContractLink } from '../../lib/utils/stellarchain-helpers'

interface PoolHeaderProps {
  pool?: PoolInfo | null
  backUrl: string
  address?: StellarContractAddress
}

export function PoolHeader({
  pool,
  backUrl,
  address,
}: PoolHeaderProps): ReactElement {
  const {
    data: fetchedPool,
    isFetching,
    isPending,
  } = usePoolInfo(address || null)

  const actualPool = pool || fetchedPool
  const isLoading = isFetching || isPending

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackButton backUrl={backUrl} />
      </div>

      <div
        className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-center md:justify-between"
        aria-busy={isLoading}
      >
        {isLoading ? (
          <div className="flex items-center gap-2" aria-hidden="true">
            <div className="flex items-center">
              <SkeletonCircle radius={40} />
              <SkeletonCircle radius={40} className="-ml-3" />
            </div>
            <div className="w-32 max-w-full">
              <SkeletonText fontSize="2xl" />
            </div>
          </div>
        ) : actualPool ? (
          <div className="flex min-w-0 items-center gap-2">
            <Currency.IconList iconWidth={36} iconHeight={36}>
              <Currency.Icon disableLink currency={actualPool.token0} />
              <Currency.Icon disableLink currency={actualPool.token1} />
            </Currency.IconList>
            <h1 className="min-w-0 break-words text-2xl font-semibold tracking-wide">
              <LinkExternal href={getStellarContractLink(actualPool.address)}>
                <span className="text-primary transition-colors hover:text-pink">
                  {actualPool.token0.symbol}/{actualPool.token1.symbol}
                </span>
              </LinkExternal>
            </h1>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-secondary-foreground">
          {actualPool || isLoading ? (
            <div className="flex items-center gap-1.5">
              <span className="font-semibold tracking-tighter">Fee</span>
              {actualPool ? (
                formatFee(actualPool.fee, 2)
              ) : (
                <div className="w-11" aria-hidden="true">
                  <SkeletonText fontSize="sm" />
                </div>
              )}
            </div>
          ) : null}
          <div className="flex items-center gap-1.5">
            <span className="font-semibold tracking-tighter">Network</span>
            Stellar
          </div>
          {isLoading ? (
            <>
              <TokenContractLinkSkeleton />
              <TokenContractLinkSkeleton />
            </>
          ) : actualPool ? (
            <>
              <TokenContractLink token={actualPool.token0} />
              <TokenContractLink token={actualPool.token1} />
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function TokenContractLinkSkeleton(): ReactElement {
  return (
    <div className="flex h-6 items-center gap-1.5" aria-hidden="true">
      <div className="w-9">
        <SkeletonText fontSize="sm" />
      </div>
      <div className="w-[7.5rem]">
        <SkeletonText fontSize="sm" />
      </div>
    </div>
  )
}

function TokenContractLink({ token }: { token: StellarToken }): ReactElement {
  return (
    <div className="flex items-center gap-1.5">
      <span className="font-semibold tracking-tighter">{token.symbol}</span>
      <LinkExternal href={getStellarContractLink(token.address)}>
        <span className="inline-flex items-center gap-1 text-sm font-medium text-secondary-foreground hover:text-pink">
          {formatAddress(token.address)}
          <ArrowTopRightOnSquareIcon className="size-3" />
        </span>
      </LinkExternal>
    </div>
  )
}
