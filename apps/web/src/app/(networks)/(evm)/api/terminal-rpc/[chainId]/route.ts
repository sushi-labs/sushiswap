import { isTerminalChainId } from '@sushiswap/graph-client/data-api'
import { checkBotId } from 'botid/server'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { getRpcHeaders, getRpcUrl } from 'src/lib/rpc'
import { TERMINAL_RPC_PROVIDERS } from 'src/lib/wagmi/transactions/terminal-rpc-config'
import type { EvmAddress } from 'sushi/evm'
import {
  type Hex,
  isAddress,
  isAddressEqual,
  isHash,
  keccak256,
  parseTransaction,
  recoverTransactionAddress,
  type TransactionSerialized,
} from 'viem'
import { z } from 'zod'
import { isPrivyTerminalEvmWallet } from './privy-wallet-ownership'

const maxBodyLength = 256 * 1024
const addressSchema = z.custom<EvmAddress>(
  (address) => typeof address === 'string' && isAddress(address),
)
const signedTransactionSchema = z.custom<TransactionSerialized>(
  (raw) => typeof raw === 'string' && /^0x(?:[0-9a-fA-F]{2})+$/.test(raw),
)
const rpcRequest = z.discriminatedUnion('method', [
  z.object({
    method: z.literal('eth_getTransactionCount'),
    address: addressSchema,
  }),
  z.object({
    method: z.literal('eth_sendRawTransaction'),
    address: addressSchema,
    serializedTransaction: signedTransactionSchema,
  }),
])
const rpcResult = z.object({ id: z.literal(1), result: z.string() })
const rpcError = z.object({
  id: z.literal(1),
  error: z.object({ message: z.string() }),
})

let verificationKeys: ReturnType<typeof createRemoteJWKSet> | undefined

function reply(data: object, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ chainId: string }> },
): Promise<Response> {
  const { chainId: chainParam } = await params
  const chainId = Number(chainParam)
  if (!/^\d+$/.test(chainParam) || !isTerminalChainId(chainId)) {
    return reply({ error: 'Unsupported terminal chain' }, 404)
  }

  try {
    const { isBot } = await checkBotId({
      advancedOptions: { checkLevel: 'basic' },
    })
    if (isBot) return reply({ error: 'Bot verification failed' }, 403)
  } catch {
    return reply({ error: 'Bot verification unavailable' }, 503)
  }

  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID
  const appSecret = process.env.PRIVY_APP_SECRET
  const token = request.headers
    .get('Authorization')
    ?.match(/^Bearer (\S+)$/i)?.[1]
  if (!appId || !appSecret) {
    return reply({ error: 'Terminal sign-in is unavailable' }, 503)
  }
  if (!token) return reply({ error: 'Sign in to your terminal wallet' }, 401)

  let userId: string
  try {
    verificationKeys ??= createRemoteJWKSet(
      new URL(
        `https://api.privy.io/v1/apps/${encodeURIComponent(appId)}/jwks.json`,
      ),
    )
    const { payload } = await jwtVerify(token, verificationKeys, {
      algorithms: ['ES256'],
      audience: appId,
      issuer: 'privy.io',
      requiredClaims: ['exp', 'iat', 'sid', 'sub'],
    })
    if (!payload.sub) {
      return reply({ error: 'Could not verify your terminal session' }, 401)
    }
    userId = payload.sub
  } catch {
    return reply({ error: 'Could not verify your terminal session' }, 401)
  }

  const provider = TERMINAL_RPC_PROVIDERS[chainId]
  const servoToken = process.env.SERVO_API_KEY
  if (provider.provider === 'servo' ? !servoToken : !process.env.DRPC_ID) {
    return reply({ error: 'Terminal transaction RPC is unavailable' }, 503)
  }

  if (Number(request.headers.get('Content-Length')) > maxBodyLength) {
    return reply({ error: 'Terminal RPC request is too large' }, 413)
  }
  const body = await request.text().catch(() => '')
  if (body.length > maxBodyLength) {
    return reply({ error: 'Terminal RPC request is too large' }, 413)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    return reply({ error: 'Invalid terminal RPC request' }, 400)
  }
  const validated = rpcRequest.safeParse(parsed)
  if (!validated.success) {
    return reply({ error: 'Invalid terminal RPC request' }, 400)
  }

  const operation = validated.data
  let hash: Hex | undefined
  if (operation.method === 'eth_sendRawTransaction') {
    try {
      const serializedTransaction = operation.serializedTransaction
      const transaction = parseTransaction(serializedTransaction)
      if (
        transaction.chainId !== chainId ||
        !isAddressEqual(
          await recoverTransactionAddress({ serializedTransaction }),
          operation.address,
        )
      ) {
        return reply(
          { error: 'Transaction does not match this wallet and chain' },
          400,
        )
      }
      hash = keccak256(serializedTransaction)
    } catch {
      return reply({ error: 'Invalid signed transaction' }, 400)
    }
  }

  try {
    const isTerminalWallet = await isPrivyTerminalEvmWallet({
      appId,
      appSecret,
      userId,
      address: operation.address,
      signal: request.signal,
    })
    if (!isTerminalWallet) {
      return reply({ error: 'Wallet does not match your terminal wallet' }, 403)
    }
  } catch {
    return reply({ error: 'Could not verify your terminal wallet' }, 503)
  }

  try {
    const url =
      provider.provider === 'servo' ? provider.url : getRpcUrl(provider.network)
    const authHeaders =
      provider.provider === 'servo'
        ? { Authorization: `Bearer ${servoToken}` }
        : getRpcHeaders()
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: operation.method,
        params:
          operation.method === 'eth_sendRawTransaction'
            ? [operation.serializedTransaction]
            : [operation.address, 'pending'],
      }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]),
    })
    const data: unknown = await response.json()
    const result = rpcResult.safeParse(data)
    if (response.ok && result.success) {
      if (
        hash
          ? isHash(result.data.result) &&
            result.data.result.toLowerCase() === hash
          : /^0x(?:0|[1-9a-fA-F][0-9a-fA-F]*)$/.test(result.data.result)
      ) {
        return reply({ result: result.data.result })
      }
    }
    const error = rpcError.safeParse(data)
    if (response.ok && error.success) {
      if (hash && /\balready known\b/i.test(error.data.error.message)) {
        return reply({ result: hash })
      }
      return reply(
        {
          error: hash
            ? 'The RPC rejected the transaction'
            : 'Could not read the pending nonce',
        },
        422,
      )
    }
  } catch {
    // A submission can reach the provider even if the response never arrives.
  }

  return reply(
    {
      error: hash
        ? 'Transaction submission could not be confirmed. Check your activity before trying again.'
        : 'Could not read the pending nonce',
    },
    502,
  )
}
