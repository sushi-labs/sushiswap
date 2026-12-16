'use client'

import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import type {
  TerminalDefinition,
  TerminalHook,
} from '@sushiswap/graph-client/data-api'
import { Button, SkeletonText } from '@sushiswap/ui'
import type { ReactNode } from 'react'
import { formatCheckTime } from '../../../_lib/format'
import { AddressLink } from '../../../_ui/address-link'
import { SectionCard } from '../../../_ui/section-card'
import { Detail, InsightPopover } from '../insight-popover'
import { usePoolDetails } from '../pool-data-provider'
import { HookRates } from './hook-rates'
import {
  HookSimulation,
  simulationWarning,
  useHookSimulation,
} from './hook-simulation'
import { usePoolHook } from './use-pool-hook'

type PoolHook = NonNullable<
  Extract<TerminalDefinition, { __typename: 'TerminalUniswapV4Pool' }>['hook']
>
type Info = NonNullable<TerminalHook['info']>

const capabilities = {
  BLOCK_SWAPS: 'Block swaps',
  CHANGE_SWAP_AMOUNTS: 'Change swap amounts',
  SET_SWAP_FEE: 'Set swap fees',
  BLOCK_LIQUIDITY_ADDS: 'Block liquidity deposits',
  BLOCK_LIQUIDITY_REMOVALS: 'Block liquidity withdrawals',
  TAKE_FROM_LIQUIDITY: 'Take a share of deposits or withdrawals',
} satisfies Record<PoolHook['capabilities'][number], string>

const sources = {
  SOURCIFY_EXACT: 'Exact match on Sourcify',
  SOURCIFY_MATCH: 'Match on Sourcify',
  ETHERSCAN: 'Verified on Etherscan',
  ETHERSCAN_SIMILAR: 'Similar code on Etherscan',
  SOURCIFY_MISS: 'No match on Sourcify',
  NOT_FOUND: 'No match found',
} satisfies Record<NonNullable<Info['contract']['sourceMatch']>, string>

const freshness = {
  CURRENT: 'Current',
  STALE: 'Stale',
  PENDING: 'Pending',
  INVALIDATED: 'Awaiting recheck',
}

function ContractDetails({ info }: { info: Info | null }): ReactNode {
  const { chainId } = usePoolDetails()
  const check = info?.contract
  const contract =
    check?.freshness === 'CURRENT' || check?.freshness === 'STALE'
      ? check
      : null
  const owner = contract?.owner
  return (
    <>
      <section className="space-y-2 border-t border-accent px-4 py-3">
        <h4 className="text-xs font-semibold">Contract</h4>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-2 text-xs">
          {!info && <Detail label="Contract check">Unavailable</Detail>}
          {info && (
            <Detail label="First pool">Block {info.firstSeenBlock}</Detail>
          )}
          {contract && (
            <>
              <Detail label="Source">
                {contract.sourceMatch
                  ? sources[contract.sourceMatch]
                  : 'Unknown'}
              </Detail>
              <Detail label="Proxy">
                {contract.proxy ??
                  (contract.codeHash ? 'None detected' : 'Unknown')}
              </Detail>
              {contract.implementation && (
                <Detail label="Implementation">
                  <AddressLink
                    chainId={chainId}
                    address={contract.implementation}
                    kind="contract"
                    copyable
                  />
                </Detail>
              )}
              {contract.beacon && (
                <Detail label="Beacon">
                  <AddressLink
                    chainId={chainId}
                    address={contract.beacon}
                    kind="contract"
                    copyable
                  />
                </Detail>
              )}
              <Detail label="Owner">
                {owner ? (
                  <>
                    {owner.kind === 'ZERO_OR_BURN'
                      ? 'Zero or burn'
                      : owner.kind === 'ACCOUNT'
                        ? 'Account'
                        : 'Contract'}{' '}
                    <AddressLink
                      chainId={chainId}
                      address={owner.address}
                      copyable
                    />
                  </>
                ) : (
                  'Unknown'
                )}
              </Detail>
            </>
          )}
        </dl>
      </section>
      {check && (
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-t border-accent bg-muted px-4 py-2.5 text-xs text-muted-foreground">
          <Detail label="Contract check">{freshness[check.freshness]}</Detail>
          {check.observedAt != null && (
            <Detail label="Checked">{formatCheckTime(check.observedAt)}</Detail>
          )}
          {check.observedBlock && (
            <Detail label="Observation block">{check.observedBlock}</Detail>
          )}
        </dl>
      )}
    </>
  )
}

export function HookInsights({ hook }: { hook: PoolHook }): ReactNode {
  const { chainId } = usePoolDetails()
  const { data, isError, refetch } = usePoolHook(hook.address)
  const simulation = useHookSimulation(hook.address)
  const warning = simulation && simulationWarning(simulation)
  const info = isError ? null : (data?.info ?? null)
  return (
    <SectionCard
      title={
        <span className="flex flex-col gap-1">
          <span className="text-base font-semibold">Pool hook</span>
          <AddressLink
            chainId={chainId}
            address={hook.address}
            kind="contract"
            copyable
          />
        </span>
      }
      action={
        <InsightPopover
          label="Pool hook security details"
          trigger="Security details"
          className="py-2 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <div className="space-y-4 p-4">
            <h3 className="text-base font-semibold">Hook permissions</h3>
            {hook.capabilities.length > 0 ? (
              <ul
                aria-label="What this hook can do"
                className="flex flex-wrap gap-1.5"
              >
                {hook.capabilities.map((key) => (
                  <li
                    key={key}
                    className="rounded-md bg-muted px-2 py-1 text-xs"
                  >
                    {capabilities[key] ??
                      key.toLowerCase().replaceAll('_', ' ')}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">
                No additional permissions reported.
              </p>
            )}
            {simulation && <HookSimulation trade={simulation} />}
          </div>
          <ContractDetails info={info} />
        </InsightPopover>
      }
    >
      {isError || data === null ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 text-sm text-muted-foreground"
        >
          Hook analytics unavailable.
          <Button size="xs" variant="secondary" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : data ? (
        <>
          {data.description && (
            <p className="break-words text-xs leading-relaxed text-muted-foreground">
              {data.description}
            </p>
          )}
          <HookRates
            swapFee={data.swapFee}
            charge={data.charge}
            canCharge={hook.capabilities.includes('CHANGE_SWAP_AMOUNTS')}
          />
        </>
      ) : (
        <SkeletonText fontSize="sm" />
      )}
      {warning && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400">
          <ExclamationTriangleIcon aria-hidden="true" className="size-4" />
          {warning}
        </p>
      )}
    </SectionCard>
  )
}
