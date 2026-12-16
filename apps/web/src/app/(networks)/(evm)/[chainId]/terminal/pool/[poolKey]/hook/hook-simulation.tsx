import type { TerminalTokenSecurity } from '@sushiswap/graph-client/data-api'
import type { ReactNode } from 'react'
import { type EvmAddress, isEvmAddressEqual } from 'sushi/evm'
import { formatCheckTime } from '../../../_lib/format'
import { useTokenSecurity } from '../holders/use-token-security'
import { Detail } from '../insight-popover'
import { usePoolDetails } from '../pool-data-provider'

type Report = NonNullable<TerminalTokenSecurity['honeypot']>
type Swap = Report['hookTrades'][number]['buy']
const share = new Intl.NumberFormat('en', {
  style: 'percent',
  maximumFractionDigits: 4,
})

function measurement(value: number | null): string {
  return value == null || !Number.isFinite(value) ? '—' : share.format(value)
}

function hasFill(swap: Swap): boolean {
  return swap.succeeded && swap.filled != null && swap.filled > 0
}

function SimulationRow({
  side,
  swap,
}: {
  side: string
  swap: Swap
}): ReactNode {
  const filled = hasFill(swap)
  return (
    <tr>
      <th scope="row" className="py-2 text-left font-medium">
        {side}
      </th>
      <td>
        {!swap.succeeded ? (
          <span className="text-red-700 dark:text-red-400">Failed</span>
        ) : swap.filled === 0 ? (
          'No fill'
        ) : (
          measurement(swap.filled)
        )}
      </td>
      <td>{filled ? measurement(swap.poolFee) : '—'}</td>
      <td>{filled ? measurement(swap.extraCost) : '—'}</td>
    </tr>
  )
}

export function useHookSimulation(address: EvmAddress) {
  const { definition } = usePoolDetails()
  const { data } = useTokenSecurity()
  const report = data?.honeypot
  const trade = report?.hookTrades.find(
    ({ pool, hook }) =>
      pool.toLowerCase() === definition.key.toLowerCase() &&
      isEvmAddressEqual(address, hook),
  )
  if (!trade || !report) return null
  return {
    ...trade,
    checkedAt: report.checkedAt,
    blockNumber: report.blockNumber,
  }
}

type Simulation = NonNullable<ReturnType<typeof useHookSimulation>>

export function simulationWarning({ buy, sell }: Simulation): string | null {
  if (!buy.succeeded) return 'Simulated buy failed'
  if (buy.filled === 0) return 'Simulated buy had no fill'
  if (sell && !sell.succeeded) return 'Simulated sell failed'
  if (sell?.filled === 0) return 'Simulated sell had no fill'
  return null
}

export function HookSimulation({ trade }: { trade: Simulation }): ReactNode {
  const { base } = usePoolDetails()
  const { buy, sell } = trade
  return (
    <div className="space-y-2 border-t border-accent pt-3 text-xs text-muted-foreground">
      <h4 className="text-xs font-semibold text-primary">
        Simulated trades · {base.symbol}
      </h4>
      <table className="w-full text-right tabular-nums [&_td]:px-2 [&_th]:px-2">
        <thead className="text-xs">
          <tr className="[&>th]:font-normal">
            <th scope="col" className="text-left">
              Side
            </th>
            <th scope="col">Filled</th>
            <th scope="col">Pool fee</th>
            <th scope="col">Extra cost</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-accent bg-muted text-xs font-medium text-primary">
          <SimulationRow side="Buy" swap={buy} />
          {sell && <SimulationRow side="Sell" swap={sell} />}
        </tbody>
      </table>
      {((hasFill(buy) && buy.extraCost != null) ||
        (sell && hasFill(sell) && sell.extraCost != null)) && (
        <p>Extra cost can include hook charges and transfer taxes.</p>
      )}
      <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1">
        {(buy.gasSensitive || sell?.gasSensitive) && (
          <Detail label="Sensitive to gas limit">
            <span className="text-amber-700 dark:text-amber-400">
              {buy.gasSensitive && sell?.gasSensitive
                ? 'Buy and sell'
                : buy.gasSensitive
                  ? 'Buy'
                  : 'Sell'}
            </span>
          </Detail>
        )}
        {sell && (
          <Detail label="Block advanced for sell">
            {trade.blockNumberAdvanced == null
              ? 'Unknown'
              : trade.blockNumberAdvanced
                ? 'Yes'
                : 'No'}
          </Detail>
        )}
      </dl>
      <p>
        {trade.blockNumber && `Block ${trade.blockNumber} · `}
        {formatCheckTime(trade.checkedAt)}
      </p>
    </div>
  )
}
