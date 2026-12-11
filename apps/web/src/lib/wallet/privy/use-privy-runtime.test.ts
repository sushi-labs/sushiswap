import type { EvmTxHash } from 'sushi/evm'
import type { SvmTxHash } from 'sushi/svm'
import { describe, expect, it, vi } from 'vitest'
import { PrivyLoginCancelledError } from './privy-login-cancelled-error'
import { privyRuntimeStore } from './privy-runtime-store'
import type { PrivyEvmWallet, PrivyRuntimeOperationHandlers } from './types'
import {
  authenticatePrivyRuntime,
  connectPrivyEvmWallet,
} from './use-privy-runtime'

function createOperations(): PrivyRuntimeOperationHandlers {
  const operations: PrivyRuntimeOperationHandlers = {
    authenticate: vi.fn(async (loginMethod) => {
      privyRuntimeStore.publishRuntime({
        authenticated: true,
        hasEvmAccount: true,
        hasSvmAccount: false,
        loginMethod,
        operations,
        walletsReady: true,
      })
    }),
    connectOrCreateEvmWallet: vi.fn(async () => undefined),
    exportEvmWallet: vi.fn(async () => undefined),
    exportSvmWallet: vi.fn(async () => undefined),
    getAccessToken: vi.fn(async () => null),
    loginSvm: vi.fn(async () => undefined),
    logout: vi.fn(async () => {
      privyRuntimeStore.publishRuntime({
        authenticated: false,
        operations,
        walletsReady: true,
      })
    }),
    sendEvmTransaction: vi.fn(async () => ({ hash: '0x01' as EvmTxHash })),
    signEvmTransaction: vi.fn(async () => '0x01' as const),
    signSvmTransaction: vi.fn(async () => ({
      signedTransaction: new Uint8Array(),
    })),
    signAndSendSvmTransaction: vi.fn(async () => ({
      signature: 'signature' as SvmTxHash,
    })),
  }
  return operations
}

function publishAuthenticatedRuntime(
  operations: PrivyRuntimeOperationHandlers,
  loginMethod: 'email' | 'twitter',
): void {
  privyRuntimeStore.publishRuntime({
    authenticated: true,
    hasEvmAccount: true,
    hasSvmAccount: false,
    loginMethod,
    operations,
    walletsReady: true,
  })
}

describe('authenticatePrivyRuntime', () => {
  it('reuses a session authenticated with the requested method', async () => {
    const operations = createOperations()
    publishAuthenticatedRuntime(operations, 'twitter')

    await authenticatePrivyRuntime('twitter', 'solana-only')

    expect(operations.logout).not.toHaveBeenCalled()
    expect(operations.authenticate).not.toHaveBeenCalled()
  })

  it('logs out before authenticating with a different method', async () => {
    const operations = createOperations()
    publishAuthenticatedRuntime(operations, 'twitter')

    await authenticatePrivyRuntime('email', 'solana-only')

    expect(operations.logout).toHaveBeenCalledOnce()
    expect(operations.authenticate).toHaveBeenCalledWith('email', 'solana-only')
    expect(privyRuntimeStore.getSnapshot()).toMatchObject({
      authenticated: true,
      loginMethod: 'email',
    })
  })
})

it('stops an EVM connection attempt when the Privy sign-in is dismissed', async () => {
  const operations = createOperations()
  const dismissal = new PrivyLoginCancelledError()
  operations.authenticate = vi.fn().mockRejectedValueOnce(dismissal)
  privyRuntimeStore.publishRuntime({
    authenticated: false,
    operations,
    walletsReady: true,
  })

  await expect(connectPrivyEvmWallet()).rejects.toBe(dismissal)

  expect(operations.authenticate).toHaveBeenCalledWith(
    undefined,
    'ethereum-only',
  )
  expect(operations.connectOrCreateEvmWallet).not.toHaveBeenCalled()
})

it('provisions an embedded EVM wallet for an authenticated Privy user', async () => {
  const operations = createOperations()
  const evmWallet = {
    address: '0x0000000000000000000000000000000000000001',
    getEthereumProvider: vi.fn(),
    switchChain: vi.fn(),
  } satisfies PrivyEvmWallet
  operations.connectOrCreateEvmWallet = vi.fn(async () => {
    privyRuntimeStore.publishRuntime({
      authenticated: true,
      primaryEvmWallet: evmWallet,
      hasEvmAccount: true,
      hasSvmAccount: true,
      operations,
      walletsReady: true,
    })
  })
  privyRuntimeStore.publishRuntime({
    authenticated: true,
    hasEvmAccount: false,
    hasSvmAccount: true,
    operations,
    walletsReady: true,
  })

  await expect(connectPrivyEvmWallet()).resolves.toBe(evmWallet)

  expect(operations.connectOrCreateEvmWallet).toHaveBeenCalledOnce()
  expect(operations.logout).not.toHaveBeenCalled()
  expect(evmWallet.getEthereumProvider).not.toHaveBeenCalled()
})

it('uses the primary wallet when a different embedded EVM wallet is active', async () => {
  const operations = createOperations()
  const primaryEvmWallet = {
    address: '0x0000000000000000000000000000000000000001',
    getEthereumProvider: vi.fn(),
    switchChain: vi.fn(),
  } satisfies PrivyEvmWallet
  privyRuntimeStore.publishRuntime({
    authenticated: true,
    primaryEvmWallet,
    evmWallet: {
      ...primaryEvmWallet,
      address: '0x0000000000000000000000000000000000000002',
    },
    hasEvmAccount: true,
    hasSvmAccount: false,
    operations,
    walletsReady: true,
  })

  await expect(connectPrivyEvmWallet()).resolves.toBe(primaryEvmWallet)
  expect(operations.connectOrCreateEvmWallet).not.toHaveBeenCalled()
})
