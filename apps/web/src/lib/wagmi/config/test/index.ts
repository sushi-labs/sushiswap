import { mock } from '@wagmi/connectors'
import { type Config, createConnector } from '@wagmi/core'
import { isPrivyE2eEnabled } from 'src/lib/wallet/privy/privy-e2e-mode'
import {
  hasPrivyEvmReconnectIntent,
  isPrivyEvmConnectorId,
  privyEvmConnector,
} from 'src/lib/wallet/privy/privy-evm-connector'
import type { EvmChainId } from 'sushi/evm'
import {
  type EIP1193Parameters,
  type EIP1193RequestOptions,
  type HttpTransport,
  http,
  type WalletRpcSchema,
} from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { createConfig } from 'wagmi'
import {
  createConnectorRestoringStorage,
  hasPersistedConnectorMatching,
} from '../persisted-connectors'
import { accounts, getTestRpcUrl, testChains } from './constants'

// const chainId = Number(
//   process.env.CHAIN_ID || process.env.NEXT_PUBLIC_CHAIN_ID || 137,
// )
const testWalletIndex = Number(
  process.env.TEST_WALLET_INDEX ||
    process.env.NEXT_PUBLIC_TEST_WALLET_INDEX ||
    0,
)

export const createTestConfig = () => {
  const storage = createConnectorRestoringStorage()
  const mockConnectorFactory = mock({
    accounts: [
      accounts.map((x) => privateKeyToAccount(x.privateKey))[testWalletIndex]
        .address,
    ],
    features: {
      reconnect: true,
    },
  })

  const mockConnector = createConnector((config) => {
    const connector = mockConnectorFactory(config)
    return {
      ...connector,
      async getProvider(parameters) {
        const provider = await connector.getProvider.call(this, parameters)
        const chain =
          config.chains.find(({ id }) => id === parameters?.chainId) ??
          config.chains[0]
        // A fork-backed swap can return its hash after the mock's 10s default.
        const transport = http(chain.rpcUrls.default.http[0], {
          timeout: 60_000,
          retryCount: 0,
        })({ chain })
        return {
          ...provider,
          request(
            args: EIP1193Parameters<WalletRpcSchema>,
            options?: EIP1193RequestOptions,
          ): Promise<unknown> {
            if (args.method === 'eth_sendTransaction')
              return transport.request(args, options)
            return provider.request(args, options)
          },
        }
      },
    }
  })

  const config: Config = createConfig({
    chains: testChains,
    transports: testChains.reduce(
      (acc, chain) => {
        acc[chain.id] = http(getTestRpcUrl(chain.id))
        return acc
      },
      {} as Record<EvmChainId, HttpTransport>,
    ),
    pollingInterval: 1_000,
    storage,
    // Reconnect only one EVM wallet in the test app. The registered Privy
    // connector restores through ordinary Wagmi hydration.
    connectors: [
      privyEvmConnector({
        getWagmiState: () => config.state,
      }),
      ...(hasPersistedConnectorMatching(isPrivyEvmConnectorId) ||
      hasPrivyEvmReconnectIntent() ||
      isPrivyE2eEnabled()
        ? []
        : [mockConnector]),
    ],
    ssr: true,
  })
  return config
}
