import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import type { Row } from '@tanstack/react-table'
import type { FC } from 'react'
import { getEvmChainById, SushiSwapProtocol } from 'sushi/evm'
import { ProtocolBadge } from '~evm/[chainId]/_ui/protocol-badge'
import type { ClaimableFees } from './claimable-fees-dialog'

export const ClaimableFeesChainCell: FC<
  Row<ClaimableFees> & { showProtocol?: boolean }
> = ({ original, showProtocol }) => {
  return (
    <div className="flex gap-2 items-center w-full">
      <NetworkIcon chainId={original.chainId} width={18} height={18} />
      <span className="font-medium text-sm whitespace-nowrap">
        {getEvmChainById(original.chainId).name}
      </span>
      {showProtocol && (
        <ProtocolBadge
          protocol={
            original.protocol === 'v4'
              ? SushiSwapProtocol.SUSHISWAP_V4
              : SushiSwapProtocol.SUSHISWAP_V3
          }
        />
      )}
    </div>
  )
}
