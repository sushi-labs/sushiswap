/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, createContext, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { refreshTerminalBalances } from './terminal-balance-refresh'
import { TerminalTradeProvider } from './terminal-trade-provider'

const mocks = vi.hoisted(() => ({
  useBalanceProvider: vi.fn(),
  refetchChain: vi.fn(),
}))

vi.mock('wagmi', () => ({
  WagmiContext: createContext(undefined),
  useConfig: () => ({ getClient: () => undefined }),
}))

vi.mock('~evm/_common/ui/balance-provider/balance-provider', () => ({
  BalanceProvider: ({ children }: { children: ReactNode }) => children,
  useBalanceProvider: mocks.useBalanceProvider,
}))

vi.mock('./terminal-trade-config', () => ({
  createTerminalTradeConfig: () => undefined,
}))

const chainId = 4663
const address = '0x000000000000000000000000000000000000000A'
const otherAddress = '0x000000000000000000000000000000000000000B'

vi.mock('./terminal-wallet-provider', () => ({
  useTerminalWallet: () => ({ address }),
}))

it('refreshes the matching ticket after any earlier balance read settles', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const queryClient = new QueryClient()
  const root = createRoot(document.createElement('div'))

  function render(isFetching: boolean): void {
    mocks.useBalanceProvider.mockReturnValue({
      state: { account: address, chains: new Map([[chainId, { isFetching }]]) },
      mutate: { refetchChain: mocks.refetchChain },
    })
    act(() =>
      root.render(
        <QueryClientProvider client={queryClient}>
          <TerminalTradeProvider chainId={chainId}>trade</TerminalTradeProvider>
        </QueryClientProvider>,
      ),
    )
  }

  try {
    render(true)
    refreshTerminalBalances(queryClient, chainId, [otherAddress])
    refreshTerminalBalances(queryClient, 5042, [address])
    render(false)
    expect(mocks.refetchChain).not.toHaveBeenCalled()

    render(true)
    refreshTerminalBalances(queryClient, chainId, [address])
    expect(mocks.refetchChain).not.toHaveBeenCalled()

    render(false)
    expect(mocks.refetchChain).toHaveBeenCalledExactlyOnceWith(chainId, {
      force: true,
    })
  } finally {
    act(() => root.unmount())
    queryClient.clear()
    vi.unstubAllGlobals()
  }
})
