'use client'

import type {
  ConnectedWallet,
  EIP1193Provider as PrivyEIP1193Provider,
  User as PrivyUser,
} from '@privy-io/react-auth'
import {
  useConnectOrCreateWallet,
  useCreateWallet as useCreateEvmWallet,
  useExportWallet as useExportEvmWallet,
  useLogin,
  usePrivy,
  useSendTransaction,
  useSignTransaction,
  useWallets,
} from '@privy-io/react-auth'
import {
  type PrivyStandardWallet,
  useCreateWallet as useCreateSvmWallet,
  useExportWallet as useExportSvmWallet,
  useStandardWallets as useSolanaStandardWallets,
} from '@privy-io/react-auth/solana'
import { getBase58Decoder } from '@solana/kit'
import type { Wallet as StandardWallet } from '@wallet-standard/base'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPrivySvmWallet } from 'src/lib/wallet/privy/create-privy-svm-wallet'
import { PrivyLoginCancelledError } from 'src/lib/wallet/privy/privy-login-cancelled-error'
import { privyRuntimeStore } from 'src/lib/wallet/privy/privy-runtime-store'
import {
  signAndSendPrivySvmTransaction,
  signPrivySvmTransaction,
} from 'src/lib/wallet/privy/privy-svm-signing'
import { provisionPrivyWallet } from 'src/lib/wallet/privy/provision-wallet'
import { registerPrivySvmWallet } from 'src/lib/wallet/privy/register-privy-svm-wallet'
import { selectTerminalEvmWallet } from 'src/lib/wallet/privy/select-terminal-evm-wallet'
import type {
  PrivyEvmWallet,
  PrivyLoginWalletChainType,
  PrivyRuntimeOperationHandlers,
  PrivySvmWallet,
} from 'src/lib/wallet/privy/types'
import {
  getPrivyLoginMethod,
  setPrivyLoginMethod,
  setPrivySvmReconnect,
} from 'src/lib/wallet/privy-storage'
import type { WalletLoginMethod } from 'src/lib/wallet/types'
import { type EvmTxHash, isEvmAddress } from 'sushi/evm'
import type { SvmAddress, SvmTxHash } from 'sushi/svm'
import type { EIP1193Provider } from 'viem'
import { PrivyProvider } from './privy-provider'

type PrivyChainType = 'ethereum' | 'solana'
type PrivyWalletAccount = Extract<
  PrivyUser['linkedAccounts'][number],
  { type: 'wallet' }
>

function toViemProvider(provider: PrivyEIP1193Provider): EIP1193Provider {
  // Privy and viem expose the same EIP-1193 surface with incompatible
  // event-listener overloads.
  return provider as unknown as EIP1193Provider
}

function createRuntimeEvmWallet(
  address: string | undefined,
  getConnectedWallet: () => ConnectedWallet | undefined,
): PrivyEvmWallet | undefined {
  if (!address || !isEvmAddress(address)) return undefined
  const normalizedAddress = address.toLowerCase()

  function getWallet(): ConnectedWallet {
    const wallet = getConnectedWallet()
    if (!wallet || wallet.address.toLowerCase() !== normalizedAddress) {
      throw new Error('Privy EVM wallet is not active')
    }
    return wallet
  }

  return {
    address,
    async getEthereumProvider() {
      return toViemProvider(await getWallet().getEthereumProvider())
    },
    async switchChain(chainId) {
      await getWallet().switchChain(chainId)
    },
  }
}

function isEmbeddedEvmWallet(wallet: ConnectedWallet): boolean {
  return (
    wallet.connectorType === 'embedded' && wallet.walletClientType === 'privy'
  )
}

function isPrivyWalletAccount(
  account: PrivyUser['linkedAccounts'][number],
  chainType: PrivyChainType,
): account is PrivyWalletAccount {
  return (
    account.type === 'wallet' &&
    account.walletClientType === 'privy' &&
    account.chainType === chainType
  )
}

/**
 * Mirrors Privy's own embedded-wallet lookup, which reads `linkedAccounts`
 * rather than the wallet hooks. `createWallet()` throws for a user who already
 * has a wallet for the chain type, so this is what must gate provisioning.
 */
function getPrivyEmbeddedAccount(
  user: PrivyUser | null,
  chainType: PrivyChainType,
): PrivyWalletAccount | undefined {
  return user?.linkedAccounts.find((account): account is PrivyWalletAccount =>
    isPrivyWalletAccount(account, chainType),
  )
}

function isPrivySvmStandardWallet(
  wallet: StandardWallet,
): wallet is PrivyStandardWallet {
  return (
    'privy:' in wallet.features &&
    'isPrivyWallet' in wallet &&
    wallet.isPrivyWallet === true
  )
}

function inferLoginMethod(
  user: PrivyUser | null,
): WalletLoginMethod | undefined {
  const supportedLoginMethods = [
    user?.email ? 'email' : undefined,
    user?.twitter ? 'twitter' : undefined,
  ].filter((method): method is WalletLoginMethod => Boolean(method))

  return supportedLoginMethods.length === 1
    ? supportedLoginMethods[0]
    : undefined
}

type PendingOperation = {
  reject(error: Error): void
  resolve(): void
}

function createPendingOperation(): {
  operation: PendingOperation
  promise: Promise<void>
} {
  let operation!: PendingOperation
  const promise = new Promise<void>((resolve, reject) => {
    operation = {
      resolve,
      reject: (error) => reject(error),
    }
  })
  return { operation, promise }
}

export function PrivyRuntime() {
  return (
    <PrivyProvider>
      <PrivyRuntimeEffects />
    </PrivyProvider>
  )
}

function PrivyRuntimeEffects() {
  const { ready, authenticated, error, getAccessToken, logout, user } =
    usePrivy()
  const [loginMethod, setLoginMethod] = useState<WalletLoginMethod | undefined>(
    getPrivyLoginMethod,
  )
  const { ready: evmWalletsReady, wallets: evmWallets } = useWallets()
  const { wallets: svmStandardWallets } = useSolanaStandardWallets()
  const { sendTransaction } = useSendTransaction()
  const { signTransaction } = useSignTransaction()
  const { createWallet: createEvmWallet } = useCreateEvmWallet()
  const { createWallet: createSvmWallet } = useCreateSvmWallet()
  const { exportWallet: exportEvmWallet } = useExportEvmWallet()
  const { exportWallet: exportSvmWallet } = useExportSvmWallet()
  const connectPendingRef = useRef<PendingOperation | undefined>(undefined)
  const loginPendingRef = useRef<PendingOperation | undefined>(undefined)

  const { connectOrCreateWallet } = useConnectOrCreateWallet({
    onSuccess: () => {
      connectPendingRef.current?.resolve()
      connectPendingRef.current = undefined
    },
    onError: (error) => {
      connectPendingRef.current?.reject(
        new Error(typeof error === 'string' ? error : 'Privy EVM login failed'),
      )
      connectPendingRef.current = undefined
    },
  })

  const { login } = useLogin({
    onComplete: ({ loginMethod: completedLoginMethod }) => {
      if (
        completedLoginMethod === 'email' ||
        completedLoginMethod === 'twitter'
      ) {
        setPrivyLoginMethod(completedLoginMethod)
        setLoginMethod(completedLoginMethod)
      }
      loginPendingRef.current?.resolve()
      loginPendingRef.current = undefined
    },
    onError: (error) => {
      setPrivyLoginMethod(undefined)
      setLoginMethod(undefined)
      loginPendingRef.current?.reject(
        error === 'exited_auth_flow'
          ? new PrivyLoginCancelledError()
          : new Error(typeof error === 'string' ? error : 'Privy login failed'),
      )
      loginPendingRef.current = undefined
    },
  })

  const embeddedEvmWallet = useMemo(
    () => evmWallets.find(isEmbeddedEvmWallet),
    [evmWallets],
  )
  const primaryEvmAddress = useMemo(
    () =>
      selectTerminalEvmWallet(
        user?.linkedAccounts.filter(
          (account): account is PrivyWalletAccount =>
            isPrivyWalletAccount(account, 'ethereum') &&
            account.connectorType === 'embedded' &&
            isEvmAddress(account.address),
        ) ?? [],
      )?.address.toLowerCase(),
    [user],
  )
  const primaryEvmWallet = useMemo(
    () =>
      evmWallets.find(
        (wallet) =>
          isEmbeddedEvmWallet(wallet) &&
          wallet.address.toLowerCase() === primaryEvmAddress,
      ),
    [evmWallets, primaryEvmAddress],
  )
  const svmStandardWallet = useMemo(
    () => svmStandardWallets.find(isPrivySvmStandardWallet) ?? null,
    [svmStandardWallets],
  )
  const embeddedEvmAccount = getPrivyEmbeddedAccount(user, 'ethereum')
  const embeddedSvmAccount = getPrivyEmbeddedAccount(user, 'solana')
  const svmWalletAddress = embeddedSvmAccount?.address
  const activeLoginMethod = loginMethod ?? inferLoginMethod(user)
  const hasEvmAccount = Boolean(embeddedEvmAccount)
  const hasSvmAccount = Boolean(embeddedSvmAccount)
  const registeredSvmWallet = useMemo(() => {
    if (!svmStandardWallet || !svmWalletAddress) return null
    return createPrivySvmWallet({
      address: svmWalletAddress as SvmAddress,
      wallet: svmStandardWallet,
    })
  }, [svmStandardWallet, svmWalletAddress])
  useEffect(() => {
    if (!registeredSvmWallet) return
    return registerPrivySvmWallet(registeredSvmWallet)
  }, [registeredSvmWallet])

  // Privy hook handles are not referentially stable across renders. Keep the
  // latest handles behind a ref so the published runtime snapshot keeps a
  // stable identity unless real wallet state changes.
  const handles = {
    authenticated,
    connectOrCreateWallet,
    createEvmWallet,
    createSvmWallet,
    embeddedEvmWallet,
    exportEvmWallet,
    exportSvmWallet,
    getAccessToken,
    login,
    logout,
    primaryEvmWallet,
    registeredSvmWallet,
    sendTransaction,
    signTransaction,
    svmWalletAddress,
  }
  const latestHandlesRef = useRef(handles)
  useEffect(() => {
    latestHandlesRef.current = handles
  })

  const operations = useMemo<PrivyRuntimeOperationHandlers>(() => {
    function startLogin({
      loginMethod,
      walletChainType,
    }: {
      loginMethod?: WalletLoginMethod
      walletChainType: PrivyLoginWalletChainType
    }): Promise<void> {
      if (loginPendingRef.current) {
        throw new Error('A Privy login is already in progress')
      }
      const pending = createPendingOperation()
      loginPendingRef.current = pending.operation
      if (loginMethod) {
        // OAuth leaves the page before the completion callback runs. Persist
        // the selected identity up front so the callback page can restore it.
        setPrivyLoginMethod(loginMethod)
        setLoginMethod(loginMethod)
      }
      try {
        latestHandlesRef.current.login({
          ...(loginMethod ? { loginMethods: [loginMethod] } : {}),
          walletChainType,
        })
      } catch (error) {
        loginPendingRef.current = undefined
        if (loginMethod) {
          setPrivyLoginMethod(undefined)
          setLoginMethod(undefined)
        }
        pending.operation.reject(
          error instanceof Error ? error : new Error('Privy login failed'),
        )
      }
      return pending.promise
    }

    return {
      authenticate(loginMethod, walletChainType) {
        return startLogin({ loginMethod, walletChainType })
      },
      async connectOrCreateEvmWallet() {
        await provisionPrivyWallet({
          authenticated: latestHandlesRef.current.authenticated,
          createWallet: latestHandlesRef.current.createEvmWallet,
          login: () => {
            if (connectPendingRef.current) {
              throw new Error('A Privy EVM login is already in progress')
            }
            const pending = createPendingOperation()
            connectPendingRef.current = pending.operation
            try {
              latestHandlesRef.current.connectOrCreateWallet()
            } catch (error) {
              connectPendingRef.current = undefined
              pending.operation.reject(
                error instanceof Error
                  ? error
                  : new Error('Privy EVM login failed'),
              )
            }
            return pending.promise
          },
        })
      },
      exportEvmWallet: (address) =>
        latestHandlesRef.current.exportEvmWallet({ address }),
      exportSvmWallet: (address) =>
        latestHandlesRef.current.exportSvmWallet({ address }),
      getAccessToken: () => latestHandlesRef.current.getAccessToken(),
      async loginSvm() {
        await provisionPrivyWallet({
          authenticated: latestHandlesRef.current.authenticated,
          createWallet: latestHandlesRef.current.createSvmWallet,
          login: () => startLogin({ walletChainType: 'solana-only' }),
        })
      },
      async logout() {
        await latestHandlesRef.current.logout()
        setPrivyLoginMethod(undefined)
        setLoginMethod(undefined)
      },
      async sendEvmTransaction({ address, transaction, uiOptions }) {
        const wallet = latestHandlesRef.current.embeddedEvmWallet
        if (!wallet || wallet.address.toLowerCase() !== address.toLowerCase()) {
          throw new Error('Privy EVM wallet is not active')
        }
        const result = await latestHandlesRef.current.sendTransaction(
          transaction,
          { address, uiOptions },
        )
        return { hash: result.hash as EvmTxHash }
      },
      async signEvmTransaction({ address, transaction }) {
        const { authenticated, primaryEvmWallet, signTransaction } =
          latestHandlesRef.current
        if (
          !authenticated ||
          primaryEvmWallet?.address.toLowerCase() !== address.toLowerCase()
        ) {
          throw new Error('Privy EVM wallet is not active')
        }
        const { signature } = await signTransaction(
          { ...transaction, from: address },
          { address, uiOptions: { showWalletUIs: false } },
        )
        return signature
      },
      async signSvmTransaction({ address, transaction }) {
        const wallet = latestHandlesRef.current.registeredSvmWallet
        if (!wallet || latestHandlesRef.current.svmWalletAddress !== address) {
          throw new Error('Privy SVM wallet is not active')
        }
        return signPrivySvmTransaction({
          address,
          transaction,
          wallet,
        })
      },
      async signAndSendSvmTransaction({ address, transaction, uiOptions }) {
        const wallet = latestHandlesRef.current.registeredSvmWallet
        if (!wallet || latestHandlesRef.current.svmWalletAddress !== address) {
          throw new Error('Privy SVM wallet is not active')
        }
        const result = await signAndSendPrivySvmTransaction({
          address,
          transaction,
          uiOptions,
          wallet,
        })
        return {
          signature: getBase58Decoder().decode(result.signature) as SvmTxHash,
        }
      },
    }
  }, [])

  useEffect(() => {
    return () => {
      connectPendingRef.current?.reject(new Error('Privy runtime unloaded'))
      loginPendingRef.current?.reject(new Error('Privy runtime unloaded'))
      connectPendingRef.current = undefined
      loginPendingRef.current = undefined
      privyRuntimeStore.setUnavailable()
    }
  }, [])

  const runtimeEvmWallet = useMemo(
    () =>
      createRuntimeEvmWallet(
        embeddedEvmWallet?.address,
        () => latestHandlesRef.current.embeddedEvmWallet,
      ),
    [embeddedEvmWallet],
  )
  const runtimePrimaryEvmWallet = useMemo(
    () =>
      createRuntimeEvmWallet(
        primaryEvmWallet?.address,
        () => latestHandlesRef.current.primaryEvmWallet,
      ),
    [primaryEvmWallet],
  )

  useEffect(() => {
    if (!error) return
    setPrivySvmReconnect(false)
    privyRuntimeStore.setError(error)
  }, [error])

  useEffect(() => {
    if (!ready || error) return
    // Privy also publishes an unauthenticated snapshot while login or OAuth
    // resume is pending. Terminal failure and logout paths own intent cleanup.
    const runtimeSvmWallet: PrivySvmWallet | undefined = svmWalletAddress
      ? { address: svmWalletAddress as SvmAddress }
      : undefined
    if (authenticated) {
      privyRuntimeStore.publishRuntime({
        authenticated: true,
        evmWallet: runtimeEvmWallet,
        primaryEvmWallet: runtimePrimaryEvmWallet,
        hasEvmAccount,
        hasSvmAccount,
        loginMethod: activeLoginMethod,
        operations,
        svmWallet: runtimeSvmWallet,
        walletsReady: evmWalletsReady,
      })
    } else {
      privyRuntimeStore.publishRuntime({
        authenticated: false,
        operations,
        walletsReady: evmWalletsReady,
      })
    }
  }, [
    authenticated,
    error,
    evmWalletsReady,
    hasEvmAccount,
    hasSvmAccount,
    activeLoginMethod,
    operations,
    ready,
    runtimeEvmWallet,
    runtimePrimaryEvmWallet,
    svmWalletAddress,
  ])

  return null
}
