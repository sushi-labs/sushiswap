import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useConnection } from './use-connection'

const mocks = vi.hoisted(() => ({
  useWagmiConnection: vi.fn(),
  useWalletConnection: vi.fn(),
}))

vi.mock('wagmi', () => ({ useConnection: mocks.useWagmiConnection }))
vi.mock('./use-wallet-connection', () => ({
  useWalletConnection: mocks.useWalletConnection,
}))

const address = '0xabcdef0000000000000000000000000000000001'
const wagmiConnection = {
  address: '0xABcdEF0000000000000000000000000000000001',
  chain: { id: 1 },
  chainId: 1,
  connector: { id: 'injected' },
  isConnected: true,
  isConnecting: false,
  isReconnecting: false,
}

describe('useConnection', () => {
  beforeEach(() => {
    mocks.useWagmiConnection.mockReturnValue(wagmiConnection)
    mocks.useWalletConnection.mockReturnValue({
      address,
      isConnected: true,
      isRestoring: false,
    })
  })

  it('returns the normalized address with the live Wagmi connection', () => {
    expect(useConnection()).toEqual({
      address,
      chain: wagmiConnection.chain,
      chainId: 1,
      connector: wagmiConnection.connector,
      isConnected: true,
      isConnecting: false,
    })
  })

  it.each([
    { isReconnecting: true, isRestoring: true },
    { isReconnecting: true, isRestoring: false },
    { isReconnecting: false, isRestoring: true },
  ])(
    'hides the persisted connection until it is live: %o',
    ({ isReconnecting, isRestoring }) => {
      mocks.useWagmiConnection.mockReturnValue({
        ...wagmiConnection,
        isReconnecting,
      })
      mocks.useWalletConnection.mockReturnValue({
        address: undefined,
        isConnected: false,
        isRestoring,
      })

      expect(useConnection()).toEqual({
        address: undefined,
        chain: undefined,
        chainId: undefined,
        connector: undefined,
        isConnected: false,
        isConnecting: true,
      })
    },
  )
})
