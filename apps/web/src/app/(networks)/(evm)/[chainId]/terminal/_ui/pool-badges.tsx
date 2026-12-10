import type { TerminalDefinition } from '@sushiswap/graph-client/data-api'
import { Chip } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { poolFeeLabel, protocolLabel } from '../_lib/protocol'

const pillClassName =
  '!rounded-full !px-2 !text-[10px] !font-normal !leading-4 !text-muted-foreground'

/** Venue and fee tier pills shown under a pool or token name. */
export function PoolBadges({
  pool,
}: {
  pool: Pick<TerminalDefinition, '__typename' | 'dex'> & {
    fee: Parameters<typeof poolFeeLabel>[0]
  }
}): ReactElement {
  return (
    <>
      <Chip variant="muted" className={pillClassName}>
        {protocolLabel(pool)}
      </Chip>
      <Chip variant="muted" className={pillClassName}>
        {poolFeeLabel(pool.fee)}
      </Chip>
    </>
  )
}
