'use client'
import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid'
import { getTerminalTokenSecurity } from '@sushiswap/graph-client/data-api'
import { Button, SkeletonText } from '@sushiswap/ui'
import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { formatCount, formatShare } from '../../../_lib/format'
import { SectionCard } from '../../../_ui/section-card'
import { Stat } from '../../../_ui/stat'
import { usePoolDetails, usePoolHolders } from '../pool-data-provider'
import { SecurityDetails } from './security-details'

export function HolderInsights(): ReactNode {
  const { chainId, base } = usePoolDetails()
  const holders = usePoolHolders()

  const security = useQuery({
    queryKey: ['terminal', 'token-security', chainId, base.address],
    queryFn: () => getTerminalTokenSecurity({ chainId, token: base.address }),
    staleTime: 30_000,
  })

  const snapshot = holders.data
  const buyers = security.data?.firstBuyers
  const verified = security.data?.verified
  const holdersPending = snapshot === undefined && !holders.isError

  return (
    <SectionCard title="Token insights">
      <dl className="grid grid-cols-3 gap-3">
        <Insight
          label="Top 10"
          loading={holdersPending}
          value={supplyShare(snapshot?.top10Balance, snapshot?.supply)}
        />
        <Insight
          label="Holders"
          loading={holdersPending}
          value={formatCount(snapshot?.holderCount)}
        />
        <Insight
          label="Burned"
          loading={holdersPending}
          value={supplyShare(snapshot?.burned, snapshot?.supply)}
        />
        <Insight
          label={
            <span title="Of the first 100 distinct buyers (or fewer), how many still hold at least 95% of their first buy">
              Snipers
            </span>
          }
          loading={security.isPending}
          value={
            buyers
              ? `${formatCount(buyers.holding)} / ${formatCount(buyers.count)}`
              : '—'
          }
        />
        <Insight
          label="Verified"
          loading={security.isPending}
          value={
            verified ? (
              <a
                href={`https://repo.sourcify.dev/${chainId}/${base.address}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Yes, view verified contract on Sourcify"
                className="inline-flex items-center gap-1 underline underline-offset-2"
              >
                Yes
                <ArrowTopRightOnSquareIcon
                  aria-hidden="true"
                  className="size-3"
                />
              </a>
            ) : verified === false ? (
              'No'
            ) : (
              '—'
            )
          }
        />
        <Insight
          label="Security scan"
          loading={security.isPending}
          value={<SecurityDetails report={security.data?.honeypot} />}
        />
      </dl>
      {holders.isError && (
        <Retry
          message="Holder data unavailable."
          onRetry={() => holders.refetch()}
        />
      )}
      {security.isError && (
        <Retry
          message="Token checks unavailable."
          onRetry={() => security.refetch()}
        />
      )}
    </SectionCard>
  )
}

function supplyShare(
  balance: string | undefined,
  supply: string | undefined,
): string {
  if (balance === undefined || supply === undefined || BigInt(supply) <= 0n)
    return '—'
  return formatShare(
    Number((10_000n * BigInt(balance)) / BigInt(supply)) / 10_000,
  )
}

function Insight({
  label,
  value,
  loading,
}: {
  label: ReactNode
  value: ReactNode
  loading: boolean
}): ReactNode {
  return (
    <Stat label={label} align="center">
      {loading ? (
        <div className="w-14">
          <SkeletonText fontSize="sm" />
        </div>
      ) : (
        value
      )}
    </Stat>
  )
}

function Retry({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}): ReactNode {
  return (
    <div role="alert" className="flex items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground">{message}</span>
      <Button size="xs" variant="secondary" onClick={onRetry}>
        Retry
      </Button>
    </div>
  )
}
