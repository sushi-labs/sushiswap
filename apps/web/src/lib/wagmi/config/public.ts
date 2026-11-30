import type { Config, CreateConfigParameters } from '@wagmi/core'
import type { evmChains } from 'sushi/evm'
import { type PublicEvmChainId, publicChains, publicTransports } from './viem'

export const publicWagmiConfig = {
  chains: publicChains,
  transports: publicTransports,
  batch: {
    multicall: {
      wait: 64,
    },
  },
} as const satisfies CreateConfigParameters

type _PublicWagmiConfig = Config<
  (typeof publicWagmiConfig)['chains'],
  (typeof publicWagmiConfig)['transports']
>

type SdkChain = (typeof evmChains)[number]['viemChain']
type RetiredSdkChain = Exclude<SdkChain, { id: PublicEvmChainId }>

// Speedup
export type PublicWagmiConfig = Omit<_PublicWagmiConfig, 'chains'> & {
  // Keep the SDK's chain ID types at hook boundaries. The runtime config
  // above only registers chains with an active transport.
  chains: [_PublicWagmiConfig['chains'][number] | RetiredSdkChain]
}
