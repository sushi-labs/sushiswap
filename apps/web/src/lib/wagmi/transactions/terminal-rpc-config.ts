import type { TerminalChainId } from '@sushiswap/graph-client/data-api'
import { EvmChainId } from 'sushi/evm'

type TerminalRpcProvider =
  | { provider: 'servo'; url: string }
  | { provider: 'drpc'; network: string }

export const TERMINAL_RPC_PROVIDERS = {
  [EvmChainId.ROBINHOOD]: {
    provider: 'servo',
    url: 'https://robinhood-rpc.servo.auction/',
  },
  [EvmChainId.ARC]: { provider: 'drpc', network: 'arc' },
} as const satisfies Record<TerminalChainId, TerminalRpcProvider>
