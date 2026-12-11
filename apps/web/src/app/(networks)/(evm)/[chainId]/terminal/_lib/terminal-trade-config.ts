import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import { createConnector } from '@wagmi/core'
import { sendTerminalTransaction } from 'src/lib/wagmi/transactions/terminal-transaction-client'
import type { EvmAddress } from 'sushi/evm'
import {
  type Account,
  type Chain,
  type Client,
  createClient,
  custom,
  type Transport,
} from 'viem'
import { type Config, createConfig } from 'wagmi'

type Transaction = Parameters<typeof sendTerminalTransaction>[0]['transaction']
type SendRequest = Omit<Transaction, 'to'> & {
  account?: Account | EvmAddress | null
  chain?: Pick<Chain, 'id'> | null
  to?: EvmAddress | null
}

function terminalConnector(
  chain: Chain,
  chainId: TerminalChainId,
  address: EvmAddress,
) {
  const client = createClient({
    account: address,
    chain,
    transport: custom({
      async request() {
        throw new Error(
          'Direct wallet RPC requests are unavailable in Terminal',
        )
      },
    }),
  }).extend(() => ({
    // Viem also uses this action to submit encoded contract writes.
    async sendTransaction({
      account,
      chain: requestedChain,
      to,
      data,
      gas,
      gasPrice,
      maxFeePerGas,
      maxPriorityFeePerGas,
      value,
    }: SendRequest) {
      const sender = typeof account === 'string' ? account : account?.address
      if (
        !to ||
        (sender && sender.toLowerCase() !== address.toLowerCase()) ||
        (requestedChain && requestedChain.id !== chainId)
      ) {
        throw new Error(
          'Transaction does not match the Terminal wallet and network',
        )
      }

      return sendTerminalTransaction({
        chainId,
        address,
        transaction: {
          to,
          data,
          gas,
          gasPrice,
          maxFeePerGas,
          maxPriorityFeePerGas,
          value,
        },
      })
    },
  }))

  return createConnector(() => ({
    id: 'terminal-privy',
    name: 'Terminal Wallet',
    type: 'terminal-privy',
    async connect() {
      throw new Error('Connect the Terminal wallet through Privy')
    },
    async disconnect() {},
    async getAccounts() {
      return [address]
    },
    async getChainId() {
      return chainId
    },
    async getClient({ chainId: requestedChainId } = {}) {
      if (requestedChainId && requestedChainId !== chainId) {
        throw new Error('Transaction does not match the Terminal network')
      }
      return client
    },
    async getProvider() {
      return undefined
    },
    async isAuthorized() {
      return false
    },
    onAccountsChanged() {},
    onChainChanged() {},
    onDisconnect() {},
  }))
}

export function createTerminalTradeConfig(
  readClient: Client<Transport, Chain>,
  chainId: TerminalChainId,
  address: EvmAddress | undefined,
): Config {
  const chain = readClient.chain
  if (chain.id !== chainId) {
    throw new Error('Terminal RPC client does not match the market network')
  }
  const config = createConfig({
    chains: [chain],
    client: () => readClient,
    connectors: address ? [terminalConnector(chain, chainId, address)] : [],
    multiInjectedProviderDiscovery: false,
    storage: null,
  })
  const [connector] = config.connectors
  if (connector && address) {
    // The Terminal wallet provider already authenticated the embedded account.
    connector.emitter.emit('connect', { accounts: [address], chainId })
  }
  return config
}
