import { EvmChainId, evmChains } from 'sushi/evm'
import { describe, expect, test } from 'vitest'
import { publicChains, publicTransports } from './viem'

describe('publicChains', () => {
  test('omits retired chains that are still in the V4 SDK canary', () => {
    const ids = new Set<number>(publicChains.map(({ id }) => id))

    expect(ids.has(EvmChainId.HARMONY)).toBe(false)
    expect(ids.has(EvmChainId.BLAST)).toBe(false)
    expect(ids.has(EvmChainId.ZKLINK)).toBe(false)
  })

  test.each(publicChains)(
    'preserves public chain metadata and overrides only Privy for $name',
    (chain) => {
      const sourceChain = evmChains.find(
        ({ viemChain }) => viemChain.id === chain.id,
      )?.viemChain
      const transportUrl = publicTransports[chain.id]({
        chain: undefined,
      }).value?.url

      expect(chain.rpcUrls.default).toEqual(
        chain.id === EvmChainId.ARC
          ? { http: ['https://rpc.quicknode.mainnet.arc.io'] }
          : sourceChain?.rpcUrls.default,
      )
      expect(chain.nativeCurrency).toEqual(sourceChain?.nativeCurrency)
      expect(chain.blockExplorers).toEqual(sourceChain?.blockExplorers)
      // Privy's browser clients use the same proxy as Wagmi.
      expect(chain.rpcUrls.privyWalletOverride?.http).toEqual([transportUrl])
    },
  )
})
