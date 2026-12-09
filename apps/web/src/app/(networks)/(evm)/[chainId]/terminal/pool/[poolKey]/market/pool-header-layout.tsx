import { Card } from '@sushiswap/ui'
import type { ReactNode } from 'react'
import { Stat } from '../../../_ui/stat'

interface PoolHeaderLayoutProps {
  identity: ReactNode
  marketCap: ReactNode
  price: ReactNode
  liquidity: ReactNode
  fees: ReactNode
  delayed?: boolean
}

export function PoolHeaderLayout({
  identity,
  marketCap,
  price,
  liquidity,
  fees,
  delayed,
}: PoolHeaderLayoutProps) {
  return (
    <Card className="flex flex-wrap items-center gap-x-12 gap-y-4 px-4 py-3">
      <div className="min-w-0 basis-[296px]">{identity}</div>
      <dl className="flex min-w-0 max-w-[500px] flex-[1_1_465px] flex-wrap items-end gap-x-8 gap-y-3">
        <Stat
          label="Market cap"
          size="lg"
          className="!min-w-max flex-[1_1_96px]"
        >
          {marketCap}
        </Stat>
        <Stat label="Price" className="!min-w-max flex-[1_1_82px]">
          {price}
        </Stat>
        <Stat label="Liquidity" className="!min-w-max flex-[1_1_85px]">
          {liquidity}
        </Stat>
        <Stat label="Fees (24h)" className="!min-w-max flex-[1_1_106px]">
          {fees}
        </Stat>
        {delayed && (
          <span className="pb-0.5 text-xs text-yellow">Refresh delayed</span>
        )}
      </dl>
    </Card>
  )
}
