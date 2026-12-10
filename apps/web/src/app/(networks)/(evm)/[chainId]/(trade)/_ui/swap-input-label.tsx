import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { useMemo } from 'react'
import { getNetworkName } from 'src/lib/network'
import type { ChainId } from 'sushi'

export const SwapInputLabel = ({
  chainId,
  type,
}: {
  chainId: ChainId
  type: 'INPUT' | 'OUTPUT' | 'SELL' | 'BUY'
}) => {
  const label = useMemo(() => {
    switch (type) {
      case 'INPUT':
        return 'From:'
      case 'SELL':
        return 'Sell:'
      case 'OUTPUT':
        return 'To:'
      case 'BUY':
        return 'Buy:'
    }
  }, [type])
  return (
    <div className="flex items-center text-xs">
      <p className="text-primary mr-1">{label}</p>
      <NetworkIcon chainId={chainId} width={14} height={14} />
      <p className="ml-0.5 text-muted-foreground">{getNetworkName(chainId)}</p>
    </div>
  )
}
