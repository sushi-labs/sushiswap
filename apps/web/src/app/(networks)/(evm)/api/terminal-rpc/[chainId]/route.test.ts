import { Buffer } from 'node:buffer'
import { type EvmAddress, EvmChainId } from 'sushi/evm'
import { keccak256 } from 'viem'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { POST } from './route'

const { checkBotId, jwtVerify } = vi.hoisted(() => ({
  checkBotId: vi.fn(),
  jwtVerify: vi.fn(),
}))
vi.mock('botid/server', () => ({ checkBotId }))
vi.mock('jose', () => ({ createRemoteJWKSet: vi.fn(), jwtVerify }))

const account = privateKeyToAccount(generatePrivateKey())
const otherAccount = privateKeyToAccount(generatePrivateKey())
const userId = 'did:privy:terminal-user'
const privyUrl = `https://api.privy.io/v1/users/${encodeURIComponent(userId)}`
const fetchPrivyUser = vi.fn()
const fetch = vi.fn()

function embeddedWallet(address: EvmAddress, walletIndex = 0) {
  return {
    type: 'wallet',
    chain_type: 'ethereum',
    wallet_client_type: 'privy',
    connector_type: 'embedded',
    wallet_index: walletIndex,
    address,
  }
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_PRIVY_APP_ID', 'privy-app')
  vi.stubEnv('PRIVY_APP_SECRET', 'privy-secret')
  vi.stubEnv('SERVO_API_KEY', 'servo-secret')
  vi.stubEnv('DRPC_ID', 'drpc-secret')
  vi.stubGlobal('fetch', (url: string, init: RequestInit) =>
    url.startsWith('https://api.privy.io/v1/users/')
      ? fetchPrivyUser(url, init)
      : fetch(url, init),
  )
  checkBotId.mockResolvedValue({ isBot: false })
  jwtVerify.mockResolvedValue({ payload: { sub: userId } })
  fetchPrivyUser.mockImplementation(async () =>
    Response.json({
      id: userId,
      linked_accounts: [embeddedWallet(account.address)],
    }),
  )
})

afterEach(() => {
  vi.resetAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function request(chainId: EvmChainId, body: object): Promise<Response> {
  return POST(
    new Request(`https://sushi.com/api/terminal-rpc/${chainId}`, {
      method: 'POST',
      headers: { Authorization: 'Bearer privy-user-token' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ chainId: String(chainId) }) },
  )
}

function signTransaction(chainId: EvmChainId, signer = account) {
  return signer.signTransaction({
    chainId,
    nonce: 7,
    to: account.address,
    value: 1n,
    gas: 21_000n,
    maxFeePerGas: 2n,
    maxPriorityFeePerGas: 1n,
  })
}

it('submits a signed Robinhood transaction only to SERVO', async () => {
  const serializedTransaction = await signTransaction(EvmChainId.ROBINHOOD)
  const hash = keccak256(serializedTransaction)
  fetch.mockResolvedValue(Response.json({ id: 1, result: hash }))

  const response = await request(EvmChainId.ROBINHOOD, {
    method: 'eth_sendRawTransaction',
    address: account.address,
    serializedTransaction,
  })

  expect(await response.json()).toEqual({ result: hash })
  expect(jwtVerify).toHaveBeenCalledWith(
    'privy-user-token',
    undefined,
    expect.objectContaining({
      algorithms: ['ES256'],
      audience: 'privy-app',
      issuer: 'privy.io',
      requiredClaims: ['exp', 'iat', 'sid', 'sub'],
    }),
  )
  expect(fetchPrivyUser).toHaveBeenCalledExactlyOnceWith(
    privyUrl,
    expect.objectContaining({
      headers: {
        Authorization: `Basic ${Buffer.from('privy-app:privy-secret').toString('base64')}`,
        'privy-app-id': 'privy-app',
      },
      cache: 'no-store',
      redirect: 'error',
    }),
  )
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    'https://robinhood-rpc.servo.auction/',
    expect.objectContaining({
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer servo-secret',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_sendRawTransaction',
        params: [serializedTransaction],
      }),
    }),
  )
})

it('submits a signed Arc transaction using the dRPC credential', async () => {
  const serializedTransaction = await signTransaction(EvmChainId.ARC)
  const hash = keccak256(serializedTransaction)
  fetch.mockResolvedValue(Response.json({ id: 1, result: hash }))

  const response = await request(EvmChainId.ARC, {
    method: 'eth_sendRawTransaction',
    address: account.address,
    serializedTransaction,
  })

  expect(await response.json()).toEqual({ result: hash })
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    'https://lb.drpc.live/arc',
    expect.objectContaining({
      headers: {
        'Content-Type': 'application/json',
        'Drpc-Key': 'drpc-secret',
      },
    }),
  )
})

it.each([
  [EvmChainId.ROBINHOOD, 'https://robinhood-rpc.servo.auction/'],
  [EvmChainId.ARC, 'https://lb.drpc.live/arc'],
] as const)(
  'uses the submission provider for pending nonces on %d',
  async (chainId, url) => {
    fetch.mockResolvedValue(Response.json({ id: 1, result: '0x7' }))

    const response = await request(chainId, {
      method: 'eth_getTransactionCount',
      address: account.address,
    })

    expect(await response.json()).toEqual({ result: '0x7' })
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      url,
      expect.objectContaining({
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_getTransactionCount',
          params: [account.address, 'pending'],
        }),
      }),
    )
  },
)

it('rejects unsupported methods, wrong-chain transactions, wrong signers, and invalid sessions before forwarding', async () => {
  const serializedTransaction = await signTransaction(EvmChainId.ARC)
  const route = EvmChainId.ROBINHOOD
  expect((await request(route, { method: 'eth_sendBundle' })).status).toBe(400)
  expect(
    (
      await request(route, {
        method: 'eth_sendRawTransaction',
        address: account.address,
        serializedTransaction,
      })
    ).status,
  ).toBe(400)
  expect(
    (
      await request(route, {
        method: 'eth_sendRawTransaction',
        address: account.address,
        serializedTransaction: await signTransaction(route, otherAccount),
      })
    ).status,
  ).toBe(400)
  jwtVerify.mockRejectedValueOnce(new Error('Invalid token'))
  expect(
    (
      await request(route, {
        method: 'eth_getTransactionCount',
        address: account.address,
      })
    ).status,
  ).toBe(401)
  expect(fetch).not.toHaveBeenCalled()
  expect(fetchPrivyUser).not.toHaveBeenCalled()
})

it('relays only the canonical Terminal wallet when the user has multiple embedded wallets', async () => {
  fetchPrivyUser.mockImplementation(async () =>
    Response.json({
      id: userId,
      linked_accounts: [
        embeddedWallet(otherAccount.address, 1),
        embeddedWallet(account.address),
      ],
    }),
  )

  const chainId = EvmChainId.ROBINHOOD
  const deniedNonce = await request(chainId, {
    method: 'eth_getTransactionCount',
    address: otherAccount.address,
  })
  const deniedTransaction = await request(chainId, {
    method: 'eth_sendRawTransaction',
    address: otherAccount.address,
    serializedTransaction: await signTransaction(chainId, otherAccount),
  })
  expect(deniedNonce.status).toBe(403)
  expect(deniedTransaction.status).toBe(403)
  expect(fetch).not.toHaveBeenCalled()

  fetch.mockResolvedValueOnce(Response.json({ id: 1, result: '0x7' }))
  const allowed = await request(chainId, {
    method: 'eth_getTransactionCount',
    address: account.address,
  })
  expect(await allowed.json()).toEqual({ result: '0x7' })
  expect(fetch).toHaveBeenCalledOnce()
})

it('ignores external and cross-app linked wallets', async () => {
  fetchPrivyUser.mockResolvedValueOnce(
    Response.json({
      id: userId,
      linked_accounts: [
        { ...embeddedWallet(account.address), connector_type: 'injected' },
        { type: 'cross_app', embedded_wallets: [{ address: account.address }] },
      ],
    }),
  )

  const response = await request(EvmChainId.ROBINHOOD, {
    method: 'eth_getTransactionCount',
    address: account.address,
  })
  expect(response.status).toBe(403)
  expect(fetch).not.toHaveBeenCalled()
})

it('rejects a wallet lookup that returns a different Privy user', async () => {
  fetchPrivyUser.mockResolvedValueOnce(
    Response.json({
      id: 'did:privy:another-user',
      linked_accounts: [embeddedWallet(account.address)],
    }),
  )

  const response = await request(EvmChainId.ROBINHOOD, {
    method: 'eth_getTransactionCount',
    address: account.address,
  })
  expect(response.status).toBe(503)
  expect(fetch).not.toHaveBeenCalled()
})

it('fails closed when the server Privy credential is missing', async () => {
  vi.stubEnv('PRIVY_APP_SECRET', undefined)

  const response = await request(EvmChainId.ROBINHOOD, {
    method: 'eth_getTransactionCount',
    address: account.address,
  })
  expect(response.status).toBe(503)
  expect(fetchPrivyUser).not.toHaveBeenCalled()
  expect(fetch).not.toHaveBeenCalled()
})

it('does not retry or fall back when SERVO does not respond', async () => {
  const serializedTransaction = await signTransaction(EvmChainId.ROBINHOOD)
  fetch.mockRejectedValue(new Error('Provider credential should stay private'))

  const response = await request(EvmChainId.ROBINHOOD, {
    method: 'eth_sendRawTransaction',
    address: account.address,
    serializedTransaction,
  })

  expect(response.status).toBe(502)
  expect(await response.json()).toEqual({
    error:
      'Transaction submission could not be confirmed. Check your activity before trying again.',
  })
  expect(fetch).toHaveBeenCalledTimes(1)
})
