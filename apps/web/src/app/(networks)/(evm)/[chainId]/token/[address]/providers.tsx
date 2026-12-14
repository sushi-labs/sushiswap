import { EdgeProvider } from 'src/providers/edge-config-provider'
import { getSwapEdgeConfig } from '~evm/[chainId]/(trade)/swap/get-swap-edge-config'
import { CountProvider } from '../../explore/count-provider'

export async function Providers({ children }: { children: React.ReactNode }) {
  const config = await getSwapEdgeConfig()

  return (
    <EdgeProvider config={config}>
      <CountProvider>{children}</CountProvider>
    </EdgeProvider>
  )
}
