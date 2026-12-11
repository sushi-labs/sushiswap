import { EvmChainId } from 'sushi/evm'
import { afterEach, expect, it, vi } from 'vitest'
import { sendTerminalTransaction } from './terminal-transaction-client'

const mocks = vi.hoisted(() => ({
  getSnapshot: vi.fn(),
  prepare: vi.fn(),
  fetch: vi.fn(),
  sign: vi.fn(),
}))

vi.mock('src/lib/wagmi/config/viem', () => ({
  publicClientConfig: { 4663: { chain: { id: 4663 } } },
}))
vi.mock('src/lib/wallet/privy/privy-runtime-store', () => ({
  privyRuntimeStore: { getSnapshot: mocks.getSnapshot },
}))
vi.mock('viem', async (importOriginal) => ({
  ...(await importOriginal<typeof import('viem')>()),
  createPublicClient: () => ({ prepareTransactionRequest: mocks.prepare }),
}))

const address = '0x1111111111111111111111111111111111111111'
const to = '0x2222222222222222222222222222222222222222'
const hash = `0x${'ab'.repeat(32)}`
const order = {
  chainId: EvmChainId.ROBINHOOD,
  address,
  transaction: {
    to,
    value: 10n,
    maxFeePerGas: 3n,
    maxPriorityFeePerGas: 1n,
  },
} as const

function setEmbeddedSession() {
  mocks.getSnapshot.mockReturnValue({
    status: 'ready',
    authenticated: true,
    revision: 1,
    evmWallet: { address: to },
    primaryEvmWallet: { address },
    operations: {
      getAccessToken: async () => 'privy-session',
      signEvmTransaction: mocks.sign,
    },
  })
  mocks.prepare.mockResolvedValue({
    type: 'eip1559',
    gas: 21_000n,
    maxFeePerGas: 3n,
    maxPriorityFeePerGas: 1n,
  })
  mocks.fetch.mockResolvedValueOnce(Response.json({ result: '0x7' }))
  vi.stubGlobal('fetch', mocks.fetch)
}

afterEach(() => {
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

it('signs with the embedded wallet using the provider nonce and sends only the raw result', async () => {
  setEmbeddedSession()
  mocks.sign.mockResolvedValue('0x1234')
  mocks.fetch.mockResolvedValueOnce(Response.json({ result: hash }))

  await expect(sendTerminalTransaction(order)).resolves.toBe(hash)
  expect(mocks.sign).toHaveBeenCalledExactlyOnceWith({
    address,
    transaction: {
      chainId: EvmChainId.ROBINHOOD,
      nonce: 7,
      to,
      value: 10n,
      gasLimit: 21_000n,
      maxFeePerGas: 3n,
      maxPriorityFeePerGas: 1n,
      type: 2,
    },
  })
  expect(mocks.fetch).toHaveBeenNthCalledWith(
    2,
    '/api/terminal-rpc/4663',
    expect.objectContaining({
      body: JSON.stringify({
        method: 'eth_sendRawTransaction',
        address,
        serializedTransaction: '0x1234',
      }),
    }),
  )
})

it('discards a signed transaction if the user disconnected during signing', async () => {
  setEmbeddedSession()
  mocks.sign.mockImplementation(async () => {
    mocks.getSnapshot.mockReturnValue({ status: 'ready', authenticated: false })
    return '0x1234'
  })

  await expect(sendTerminalTransaction(order)).rejects.toThrow(
    'Connect your Privy wallet to continue',
  )
  expect(mocks.fetch).toHaveBeenCalledTimes(1)
})
