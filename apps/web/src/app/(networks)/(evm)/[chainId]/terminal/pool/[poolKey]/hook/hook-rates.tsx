import type { TerminalHookEffects } from '@sushiswap/graph-client/data-api'
import { classNames } from '@sushiswap/ui'
import type { ReactNode } from 'react'
import { useCurrentBlockTimestamp } from 'src/lib/wagmi/hooks/block/use-current-block-timestamp'
import { isEvmAddressEqual } from 'sushi/evm'
import { evaluateRate } from '../../../_lib/rate-expression'
import { Stat } from '../../../_ui/stat'
import { usePoolDetails } from '../pool-data-provider'

type Rates = Pick<TerminalHookEffects, 'charge' | 'swapFee'> & {
  /** Without permission to change swap amounts, a hook cannot take a charge. */
  canCharge: boolean
}

export function HookRates(rates: Rates): ReactNode {
  const { charge, swapFee } = rates
  const next = swapFee?.nextRate
  const timed = [charge?.rate, next?.zeroForOne, next?.oneForZero].some(
    (program) => program?.some(({ op }) => op === 'TIMESTAMP'),
  )
  return timed ? <TimedRates {...rates} /> : <RateSummary {...rates} />
}

function TimedRates(rates: Rates): ReactNode {
  const { chainId } = usePoolDetails()
  const { data, isError } = useCurrentBlockTimestamp(chainId)
  return <RateSummary {...rates} timestamp={isError ? undefined : data} />
}

function percent(ppm: number | null): string {
  return ppm == null || !Number.isInteger(ppm) || ppm < 0 || ppm > 1_000_000
    ? '—'
    : `${ppm / 10_000}%`
}

function RateSummary({
  canCharge,
  charge,
  swapFee,
  timestamp,
}: Rates & { timestamp?: bigint | undefined }): ReactNode {
  const { definition, base, quote } = usePoolDetails()
  const next = swapFee?.nextRate
  const paysToken0 = isEvmAddressEqual(quote.address, definition.token0.address)
  const buy =
    next &&
    evaluateRate(paysToken0 ? next.zeroForOne : next.oneForZero, timestamp)
  const sell =
    next &&
    evaluateRate(paysToken0 ? next.oneForZero : next.zeroForOne, timestamp)
  const estimated = buy != null || sell != null
  const currency =
    charge &&
    [base, quote].find((token) =>
      isEvmAddressEqual(token.address, charge.currency),
    )
  const chargeRate = charge && evaluateRate(charge.rate, timestamp)
  if (!swapFee && !charge) return null
  return (
    <dl
      className={classNames(
        'flex divide-x divide-accent rounded-xl border border-accent bg-muted py-2.5 [&_dd]:max-w-full [&_dd]:text-base [&_dd]:font-semibold [&_dt]:text-center [&>div]:flex-1',
        canCharge && '[&>div:last-child]:flex-[1.4]',
      )}
    >
      {estimated ? (
        <>
          <Stat align="center" label="Est. buy fee">
            {percent(buy ?? null)}
          </Stat>
          <Stat align="center" label="Est. sell fee">
            {percent(sell ?? null)}
          </Stat>
        </>
      ) : (
        swapFee && (
          <Stat align="center" label="Last swap fee">
            {percent(swapFee.lastRate)}
          </Stat>
        )
      )}
      {canCharge && (
        <Stat align="center" label="Est. hook charge">
          {chargeRate != null && currency ? (
            <>
              {percent(chargeRate)}{' '}
              <span
                className="text-xs font-medium text-muted-foreground"
                title={currency.symbol}
              >
                {currency.symbol}
              </span>
            </>
          ) : (
            '—'
          )}
        </Stat>
      )}
    </dl>
  )
}
