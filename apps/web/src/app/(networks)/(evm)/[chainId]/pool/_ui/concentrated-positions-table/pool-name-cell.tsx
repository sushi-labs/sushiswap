import { Badge, Currency } from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import type { ReactElement } from 'react'
import { formatPercent } from 'sushi'
import type { EvmChainId, EvmCurrency, SushiSwapProtocol } from 'sushi/evm'
import { ProtocolBadge } from '../../../_ui/protocol-badge'

export interface PoolNameCellProps {
  chainId: EvmChainId
  protocol: SushiSwapProtocol
  token0: EvmCurrency
  token1: EvmCurrency
  fee: number | 'dynamic'
  positionId?: string
}

export function PoolNameCell({
  chainId,
  protocol,
  token0,
  token1,
  fee,
  positionId,
}: PoolNameCellProps): ReactElement {
  return (
    <div className="flex items-center gap-5">
      <div className="flex">
        <Badge
          className="border-2 border-background rounded-full z-[11]"
          position="bottom-right"
          badgeContent={
            <NetworkIcon chainId={chainId} width={14} height={14} />
          }
        >
          <Currency.IconList iconWidth={26} iconHeight={26}>
            <Currency.Icon disableLink currency={token0} />
            <Currency.Icon disableLink currency={token1} />
          </Currency.IconList>
        </Badge>
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="font-medium text-sm flex items-center gap-1 text-primary">
          {token0.symbol} <span className="font-normal text-primary">/</span>{' '}
          {token1.symbol}
        </span>
        <div className="flex flex-wrap items-center gap-1">
          <ProtocolBadge protocol={protocol} />
          <div className="text-muted-foreground bg-muted text-[10px] px-2 rounded-full">
            {fee === 'dynamic' ? 'Dynamic' : formatPercent(fee / 1_000_000)}
          </div>
          {positionId && (
            <span className="text-xs text-muted-foreground">#{positionId}</span>
          )}
        </div>
      </div>
    </div>
  )
}
