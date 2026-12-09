'use client'

import type {
  RawV4Pool,
  SushiSwapV4ChainId,
} from '@sushiswap/graph-client/data-api'
import { Card, CardContent, Message } from '@sushiswap/ui'
import { type ReactElement, useState } from 'react'
import { useV4PoolById } from 'src/lib/pool/v4'
import { getEvmChainById } from 'sushi/evm'
import type { Hash } from 'viem'
import { useV4DerivedMintInfo } from '../../../../_ui/use-v4-derived-mint-info'
import { V4LiquidityWidget } from '../../../../_ui/v4-liquidity-widget'
import { V4SelectPricesWidget } from '../../../../_ui/v4-select-prices-widget'

export function NewV4Position({
  chainId,
  poolId,
  rawPool,
}: {
  chainId: SushiSwapV4ChainId
  poolId: Hash
  rawPool: RawV4Pool
}): ReactElement {
  const [invert, setInvert] = useState(false)
  const {
    data: pool,
    isLoading,
    error,
  } = useV4PoolById({ chainId, poolId, rawPool })
  const currencyA = invert ? pool?.currency1 : pool?.currency0
  const currencyB = invert ? pool?.currency0 : pool?.currency1
  const derived = useV4DerivedMintInfo({
    currencyA,
    currencyB,
    pool: error ? undefined : pool,
    isPoolLoading: isLoading,
  })

  const unavailable = (
    <Message size="sm" variant="warning" className="col-span-full">
      Pool state is unavailable. Refresh to try again.
    </Message>
  )
  if (!isLoading && !pool) return unavailable

  return (
    <section
      className="grid grid-cols-1 md:grid-cols-[1fr_40%] gap-4"
      aria-label="Add liquidity"
    >
      {error && unavailable}
      <Card variant="outline" className="col-span-1">
        <CardContent className="pt-6">
          <V4SelectPricesWidget
            chainId={chainId}
            currencyA={currencyA}
            currencyB={currencyB}
            poolId={poolId}
            derived={derived}
            switchTokens={() => setInvert((current) => !current)}
          />
        </CardContent>
      </Card>
      <Card variant="outline" className="col-span-1 h-fit">
        <CardContent className="pt-6">
          <V4LiquidityWidget
            chainId={chainId}
            currencyA={currencyA}
            currencyB={currencyB}
            derived={derived}
            successLink={`/${getEvmChainById(chainId).key}/pool/v4/${poolId}/positions`}
          />
        </CardContent>
      </Card>
    </section>
  )
}
