'use client'

import type { ComponentProps, ReactElement } from 'react'
import {
  type EvmAddress,
  getSushiSwapV3SubgraphUrl,
  type SushiSwapV3ChainId,
} from 'sushi/evm'
import { PositionPriceChart } from '~evm/[chainId]/pool/_ui/position-price-chart'

type V3PositionPriceChartProps = Omit<
  ComponentProps<typeof PositionPriceChart>,
  'source' | 'supportsPriceHistory'
> & {
  chainId: SushiSwapV3ChainId
  address: EvmAddress
}

export function V3PositionPriceChart({
  chainId,
  address,
  ...props
}: V3PositionPriceChartProps): ReactElement {
  return (
    <PositionPriceChart
      {...props}
      source={{ protocol: 'v3', chainId, address }}
      supportsPriceHistory={getSushiSwapV3SubgraphUrl.supportsChainId(chainId)}
    />
  )
}
