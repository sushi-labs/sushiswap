'use client'
import type { ReactNode } from 'react'
import { getEvmChainById } from 'sushi/evm'
import { formatUnits } from 'viem'
import { formatAmount } from '../../../_lib/format'
import { poolFeeLabel, protocolLabel } from '../../../_lib/protocol'
import { AddressLink } from '../../../_ui/address-link'
import { SectionCard } from '../../../_ui/section-card'
import { usePoolDetails, usePoolHolders } from '../pool-data-provider'

export function BasicInfo() {
  const { chainId, definition, base, quote } = usePoolDetails()
  const holders = usePoolHolders()
  const supply = holders.data
    ? formatAmount(
        Number(formatUnits(BigInt(holders.data.supply), base.decimals)),
      )
    : '—'

  const rows: [string, ReactNode][] = [
    ['Network', getEvmChainById(chainId).name],
    ['Total supply', supply],
    ['Venue', protocolLabel(definition)],
    ['Pool fee', poolFeeLabel(definition.fee)],
    ['Quote token', quote.symbol],
    [
      `${base.symbol} address`,
      <AddressLink
        chainId={chainId}
        address={base.address}
        kind="token"
        copyable
      />,
    ],
  ]

  return (
    <SectionCard title="Basic info">
      <dl className="flex flex-col divide-y divide-accent text-sm">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="truncate text-right text-primary">{value}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  )
}
