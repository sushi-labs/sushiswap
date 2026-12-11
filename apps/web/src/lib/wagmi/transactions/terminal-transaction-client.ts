import { isTerminalChainId } from '@sushiswap/graph-client/data-api'
import { publicClientConfig } from 'src/lib/wagmi/config/viem'
import { privyRuntimeStore } from 'src/lib/wallet/privy/privy-runtime-store'
import type { PrivyEvmSigningRequest } from 'src/lib/wallet/privy/types'
import { type EvmAddress, EvmChainId, type EvmTxHash } from 'sushi/evm'
import {
  type Chain,
  createPublicClient,
  type Hex,
  isAddressEqual,
  isHash,
  type PublicClient,
} from 'viem'
import { z } from 'zod'
import { getRobinhoodTransactionFees } from './get-robinhood-transaction-fees'

interface TerminalTransactionRequest {
  to: EvmAddress
  data?: Hex
  value?: bigint
  gas?: bigint
  gasPrice?: bigint
  maxFeePerGas?: bigint
  maxPriorityFeePerGas?: bigint
}

type TerminalRpcRequest =
  | { method: 'eth_getTransactionCount'; address: EvmAddress }
  | {
      method: 'eth_sendRawTransaction'
      address: EvmAddress
      serializedTransaction: Hex
    }

const rpcResult = z.object({ result: z.string() })
const rpcError = z.object({ error: z.string() })
const pendingTransactions = new Set<string>()

function getEmbeddedWalletSession(address: EvmAddress) {
  const runtime = privyRuntimeStore.getSnapshot()
  if (
    runtime.status !== 'ready' ||
    !runtime.authenticated ||
    !runtime.primaryEvmWallet ||
    !isAddressEqual(runtime.primaryEvmWallet.address, address)
  ) {
    throw new Error('Connect your Privy wallet to continue')
  }
  return runtime
}

async function requestTerminalRpc(
  chainId: EvmChainId,
  token: string,
  operation: TerminalRpcRequest,
): Promise<string> {
  let response: Response
  try {
    response = await fetch(`/api/terminal-rpc/${chainId}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(operation),
      redirect: 'error',
    })
  } catch {
    throw new Error(
      operation.method === 'eth_sendRawTransaction'
        ? 'Transaction submission could not be confirmed. Check your activity before trying again.'
        : 'Could not read the pending nonce',
    )
  }
  const data: unknown = await response.json().catch(() => null)
  if (response.ok) {
    const result = rpcResult.safeParse(data)
    if (result.success) return result.data.result
  }
  const error = rpcError.safeParse(data)
  throw new Error(
    error.success
      ? error.data.error
      : 'Terminal transaction RPC is unavailable',
  )
}

async function prepareTransaction(
  chainId: EvmChainId,
  address: EvmAddress,
  transaction: TerminalTransactionRequest,
): Promise<Omit<PrivyEvmSigningRequest, 'nonce'>> {
  const config = publicClientConfig[chainId]
  const chain: Chain = config.chain
  const client: PublicClient = createPublicClient({
    chain,
    transport: config.transport,
  })
  const { to, data, value, gas, gasPrice, maxFeePerGas, maxPriorityFeePerGas } =
    transaction
  const supplied1559Fees = { maxFeePerGas, maxPriorityFeePerGas }
  const fees =
    chainId === EvmChainId.ROBINHOOD
      ? maxFeePerGas !== undefined && maxPriorityFeePerGas !== undefined
        ? { type: 'eip1559' as const, ...supplied1559Fees }
        : await getRobinhoodTransactionFees(chainId, client)
      : gasPrice !== undefined
        ? { type: 'legacy' as const, gasPrice }
        : supplied1559Fees
  const prepared = await client.prepareTransactionRequest({
    account: address,
    chain,
    to,
    data,
    value,
    gas,
    ...fees,
    parameters: ['fees', 'gas', 'type'],
  })
  return {
    to,
    data,
    value,
    chainId,
    gasLimit: prepared.gas,
    gasPrice: prepared.gasPrice,
    maxFeePerGas: prepared.maxFeePerGas,
    maxPriorityFeePerGas: prepared.maxPriorityFeePerGas,
    type: prepared.type === 'legacy' ? 0 : 2,
  }
}

export async function sendTerminalTransaction({
  chainId,
  address,
  transaction,
}: {
  chainId: EvmChainId
  address: EvmAddress
  transaction: TerminalTransactionRequest
}): Promise<EvmTxHash> {
  if (!isTerminalChainId(chainId)) throw new Error('Unsupported terminal chain')

  const key = `${chainId}:${address.toLowerCase()}`
  if (typeof window !== 'undefined' && navigator.locks) {
    // A fresh pending nonce must be read after the previous submission has
    // finished, including when two terminal tabs use the same wallet.
    return navigator.locks.request(
      `terminal-transaction:${key}`,
      { ifAvailable: true },
      (lock) => {
        if (!lock)
          throw new Error('A terminal transaction is already being submitted')
        return submitTerminalTransaction(chainId, address, transaction)
      },
    )
  }
  return submitTerminalTransaction(chainId, address, transaction)
}

async function submitTerminalTransaction(
  chainId: EvmChainId,
  address: EvmAddress,
  transaction: TerminalTransactionRequest,
): Promise<EvmTxHash> {
  const key = `${chainId}:${address.toLowerCase()}`
  if (pendingTransactions.has(key)) {
    throw new Error('A terminal transaction is already being submitted')
  }

  const session = getEmbeddedWalletSession(address)
  pendingTransactions.add(key)
  try {
    const token = await session.operations.getAccessToken()
    if (!token) throw new Error('Sign in to your terminal wallet')

    // SERVO pending nonces include transactions still in its private mempool.
    const [prepared, nonceHex] = await Promise.all([
      prepareTransaction(chainId, address, transaction),
      requestTerminalRpc(chainId, token, {
        method: 'eth_getTransactionCount',
        address,
      }),
    ])
    const nonce = Number(nonceHex)
    if (
      !/^0x(?:0|[1-9a-fA-F][0-9a-fA-F]*)$/.test(nonceHex) ||
      !Number.isSafeInteger(nonce)
    ) {
      throw new Error('Invalid pending nonce')
    }

    if (getEmbeddedWalletSession(address).revision !== session.revision) {
      throw new Error('Your Privy wallet session changed')
    }
    const serializedTransaction = await session.operations.signEvmTransaction({
      address,
      transaction: { ...prepared, nonce },
    })
    if (getEmbeddedWalletSession(address).revision !== session.revision) {
      throw new Error('Your Privy wallet session changed')
    }

    const hash = await requestTerminalRpc(chainId, token, {
      method: 'eth_sendRawTransaction',
      address,
      serializedTransaction,
    })
    if (!isHash(hash)) throw new Error('Invalid terminal transaction hash')
    return hash
  } finally {
    pendingTransactions.delete(key)
  }
}
