import { Container } from '@sushiswap/ui'
import { type ReactElement, Suspense } from 'react'
import type {
  UnifiedSwapChainId,
  UnifiedSwapDefaults,
} from 'src/lib/swap/unified-swap'
import { getCrossChainSwapEdgeConfig } from '../cross-chain-swap/get-cross-chain-swap-edge-config'
import { SimpleSwapWidgetSkeleton } from './_ui/simple-swap-widget-skeleton'
import { UnifiedSwapRuntime } from './_ui/unified-swap-runtime'
import { getSwapEdgeConfig } from './get-swap-edge-config'

interface UnifiedSwapProps {
  chainId: UnifiedSwapChainId
  defaultTokens?: UnifiedSwapDefaults
  embedded?: boolean
}

async function ConfiguredSwap({
  chainId,
  ...props
}: UnifiedSwapProps): Promise<ReactElement> {
  const swapConfig = await getSwapEdgeConfig()
  // Only cross-chain mode waits for its live maintenance configuration.
  const crossChainConfig = getCrossChainSwapEdgeConfig()
    .then((config) => config ?? { maintenance: true })
    .catch(() => ({ maintenance: true }))
  return (
    <UnifiedSwapRuntime
      {...props}
      defaultChainId={chainId}
      swapConfig={swapConfig}
      crossChainConfig={crossChainConfig}
    />
  )
}

export function UnifiedSwap(props: UnifiedSwapProps): ReactElement {
  return (
    <Container maxWidth={null} className="swap-widget max-w-[32.5rem]">
      <Suspense fallback={<SimpleSwapWidgetSkeleton chainId={props.chainId} />}>
        <ConfiguredSwap {...props} />
      </Suspense>
    </Container>
  )
}
