import {
  QuestionMarkCircleIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
} from '@heroicons/react/24/outline'
import type { TerminalTokenSecurity } from '@sushiswap/graph-client/data-api'
import type { ReactNode } from 'react'
import { formatCheckTime, formatCount, formatShare } from '../../../_lib/format'
import { Detail, InsightPopover } from '../insight-popover'

type Report = NonNullable<TerminalTokenSecurity['honeypot']>

const statuses = {
  HONEYPOT: {
    label: 'Honeypot detected',
    description:
      'Sells are blocked or a buy, sell, or transfer loses more than half its value beyond pool fees.',
    tone: 'text-red',
    icon: ShieldExclamationIcon,
  },
  CAUTION: {
    label: 'Caution',
    description: 'Trading restrictions may apply or some checks could not run.',
    tone: 'text-amber-700 dark:text-amber-400',
    icon: ShieldExclamationIcon,
  },
  SAFE: {
    label: 'Passed',
    description: 'The security checks ran and passed.',
    tone: 'text-green',
    icon: ShieldCheckIcon,
  },
  UNKNOWN: {
    label: 'Inconclusive',
    description:
      'No pool could be checked or all checked pools lacked liquidity.',
    tone: 'text-muted-foreground',
    icon: QuestionMarkCircleIcon,
  },
} satisfies Record<
  Report['status'],
  {
    label: string
    description: string
    tone: string
    icon: typeof ShieldCheckIcon
  }
>

const findings = {
  SELL_BLOCKED: 'A fresh wallet could not sell after waiting an hour.',
  RECIPIENT_BLOCKED: 'A wallet that received the token could not sell it.',
  ROUTER_BLOCKED: 'A router or Permit2 could not transfer tokens to the pool.',
  HOLDERS_BLOCKED: 'Multiple sampled holders could not sell.',
  HIGH_TAX:
    'A buy, sell, or transfer lost more than half its value beyond pool fees.',
  SELL_DELAYED: 'Sells failed immediately after buying.',
  TRANSFER_BLOCKED: 'A fresh wallet could not transfer the token.',
  SOME_HOLDERS_BLOCKED: 'One or two sampled holders could not sell.',
  SIZE_LIMITED: 'A larger buy or its sell failed.',
  GAS_DEPENDENT: 'The trade result depended on the gas supplied.',
  HIGH_GAS: 'A trade used more than two million gas.',
  OWNER_POWERS: 'An administrator can change trading conditions or balances.',
  UPGRADEABLE: 'The token contract can be upgraded.',
  DELEGATES: 'The token delegates to code outside a known proxy pattern.',
  TRANSFER_READS_SETTINGS: 'Transfers depend on contract settings.',
  TRANSFER_CALLS_CONTRACTS: 'Transfers call other contracts.',
  NO_SELLERS: 'Recent trades show many buyers and very few sellers.',
  CONTRACT_UNREAD: 'The token contract could not be inspected.',
  CHECKS_INCOMPLETE: 'Some security checks did not run.',
  BUY_BLOCKED: 'No checked pool let a fresh wallet buy.',
  NO_LIQUIDITY: 'The indexed pools lack usable liquidity.',
  NO_POOL: 'No funded pool could be checked.',
  SIMULATION_FAILED: 'Trade simulations failed.',
} satisfies Record<Report['reasons'][number], string>

const powers = {
  PAUSE: 'Pause transfers',
  BLACKLIST: 'Block wallets',
  FEES: 'Change fees',
  LIMITS: 'Set limits',
  BALANCES: 'Edit balances',
  UPGRADE: 'Upgrade code',
  MINT: 'Mint tokens',
  EXEMPTIONS: 'Exempt wallets',
} satisfies Record<Report['powers'][number], string>

export function SecurityDetails({
  report,
}: {
  report: Report | null | undefined
}): ReactNode {
  if (!report) return '—'

  const status = statuses[report.status]
  const StatusIcon = status.icon

  return (
    <InsightPopover
      label="Token security check"
      trigger={status.label}
      className={status.tone}
    >
      <div className={`space-y-3 p-4 ${status.tone}`}>
        <div className="flex items-center gap-2.5">
          <div className="relative p-2 before:absolute before:inset-0 before:rounded-xl before:bg-current before:opacity-10">
            <StatusIcon aria-hidden="true" className="size-6" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Token security</p>
            <h3 className="text-base font-semibold">{status.label}</h3>
          </div>
        </div>
        {report.reasons.length > 0 ? (
          <ul
            aria-label="Security findings"
            className="space-y-1.5 text-xs leading-relaxed"
          >
            {report.reasons.map((reason) => (
              <li key={reason} className="flex gap-2">
                <span
                  aria-hidden="true"
                  className="mt-[7px] size-1.5 shrink-0 rounded-full bg-current"
                />
                <span className="text-primary">{findings[reason]}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {status.description}
          </p>
        )}
      </div>

      <div className="space-y-4 px-4 pb-4">
        <dl className="grid grid-cols-3 divide-x divide-accent rounded-xl border border-accent bg-accent/30 py-2.5">
          <Tax label="Buy tax" value={report.buyTax} />
          <Tax label="Sell tax" value={report.sellTax} />
          <Tax label="Transfer tax" value={report.transferTax} />
        </dl>
        {report.hookTrades.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Buy and sell taxes show the highest extra cost across tested pools,
            including hook charges.
          </p>
        )}

        <dl className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-2 text-xs">
          <Detail label="Holders unable to sell">
            <span
              className={
                report.holdersBlocked > 0 ? 'font-semibold text-red' : undefined
              }
            >
              {report.holdersChecked
                ? `${formatCount(report.holdersBlocked)} / ${formatCount(report.holdersChecked)}`
                : '—'}
            </span>
          </Detail>
          <Detail label="Recent buyers / sellers">
            {formatCount(report.buyers)} / {formatCount(report.sellers)}
          </Detail>
          {report.proxy && <Detail label="Proxy">{report.proxy}</Detail>}
          {report.rulesSource && (
            <Detail label="Rules source">
              {report.rulesSource === 'LIST' ? 'Token list' : 'Launchpad'}
            </Detail>
          )}
        </dl>

        {report.powers.length > 0 && (
          <section className="space-y-2 border-t border-accent pt-3">
            <h4 className="text-xs font-semibold">Contract permissions</h4>
            <ul className="flex flex-wrap gap-1.5">
              {report.powers.map((power) => (
                <li
                  key={power}
                  className="rounded-md bg-accent/60 px-2 py-1 text-xs"
                >
                  {powers[power]}
                </li>
              ))}
            </ul>
          </section>
        )}
        {report.override && (
          <section className="space-y-1.5">
            <h4 className="text-xs font-semibold">Manual review</h4>
            <p className="break-words text-xs leading-relaxed text-muted-foreground">
              {report.override}
            </p>
          </section>
        )}
      </div>

      <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-t border-accent bg-accent/20 px-4 py-2.5 text-xs text-muted-foreground">
        <Detail label="Checked">{formatCheckTime(report.checkedAt)}</Detail>
        {report.blockNumber && (
          <Detail label="Simulation block">{report.blockNumber}</Detail>
        )}
      </dl>
    </InsightPopover>
  )
}

function Tax({
  label,
  value,
}: {
  label: string
  value: number | null
}): ReactNode {
  return (
    <div className="min-w-0 px-1 text-center">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={`mt-0.5 text-base font-semibold tabular-nums ${value === null ? 'text-muted-foreground' : value > 0.5 ? 'text-red' : ''}`}
      >
        {formatShare(value)}
      </dd>
    </div>
  )
}
