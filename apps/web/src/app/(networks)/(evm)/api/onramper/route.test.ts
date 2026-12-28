import { createHash, generateKeyPairSync } from 'node:crypto'
import { NextRequest } from 'next/server'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { POST } from './route'

const { privateKey } = generateKeyPairSync('ed25519', {
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
})
const wallet = privateKeyToAccount(generatePrivateKey())
const challenge = { address: wallet.address }
const ip = '2001:db8::1'
const human = {
  isHuman: true,
  isBot: false,
  isVerifiedBot: false,
  bypassed: false,
}
const { checkBotId, limit } = vi.hoisted(() => ({
  checkBotId: vi.fn(),
  limit: vi.fn(),
}))
const fetch = vi.fn()
const entries = new Map<string, string>()
let headers: Headers

vi.mock('botid/server', () => ({ checkBotId }))
vi.mock('src/lib/rate-limit', () => ({ rateLimit: () => ({ limit }) }))
vi.mock('@upstash/redis', () => ({
  Redis: {
    fromEnv: () => ({
      async set(key: string, value: string) {
        entries.set(key, value)
        return 'OK'
      },
      async getdel(key: string) {
        const value = entries.get(key)
        entries.delete(key)
        return value ?? null
      },
    }),
  },
}))

beforeEach(() => {
  vi.stubEnv('VERCEL', '1')
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('ONRAMPER_API_KEY', 'pk_test_example')
  vi.stubEnv(
    'ONRAMPER_PRIVATE_KEY',
    privateKey.replaceAll('\n', String.raw`\n`),
  )
  headers = new Headers({
    host: 'www.sushi.com',
    origin: 'https://www.sushi.com',
    'content-type': 'application/json',
    'x-real-ip': ip,
    'x-forwarded-for': '192.0.2.99',
  })
  entries.clear()
  checkBotId.mockResolvedValue(human)
  limit.mockResolvedValue({ success: true, limit: 10 })
  fetch.mockImplementation(async () =>
    Response.json({ jsonrpc: '2.0', id: 1, result: '0x00' }),
  )
  vi.stubGlobal('fetch', fetch)
})

afterEach(() => {
  vi.resetAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function post(body: unknown): Promise<Response> {
  return POST(
    new NextRequest('https://www.sushi.com/api/onramper', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    }),
  )
}

async function startCheckout(): Promise<string> {
  const response = await post(challenge)
  expect(response.ok).toBe(true)
  const cookie = response.headers.get('set-cookie') ?? ''
  expect(cookie).toMatch(/^__Host-onramper=/)
  headers.set('cookie', cookie.split(';')[0])
  return z.strictObject({ message: z.string() }).parse(await response.json())
    .message
}

async function signChallenge(account = wallet) {
  const message = await startCheckout()
  return { signature: await account.signMessage({ message }) }
}

it('checks BotID on both requests and signs the verified wallet and edge IP once', async () => {
  const proof = await signChallenge()
  const response = await post(proof)
  expect(response.headers.get('cache-control')).toContain('no-store')
  expect(checkBotId).toHaveBeenCalledTimes(2)
  expect(checkBotId).toHaveBeenCalledWith({
    advancedOptions: { checkLevel: 'basic' },
  })
  const url = new URL((await response.json()).url)
  expect(url.origin).toBe('https://buy.onramper.dev')
  expect(Object.fromEntries(url.searchParams)).toMatchObject({
    apiKey: 'pk_test_example',
    defaultCrypto: 'ETH',
    endUserIpHash: createHash('sha256').update(ip).digest('hex'),
    isAddressEditable: 'false',
    onlyCryptos: 'ETH',
    wallets: `eth:${wallet.address}`,
    themeName: 'sushi',
    sigV2: expect.stringMatching(/^v2:/),
    sigV2Fields:
      'apiKey,defaultCrypto,endUserIpHash,isAddressEditable,onlyCryptos,wallets',
  })
  expect((await post(proof)).ok).toBe(false)
  await startCheckout()
  expect((await post(proof)).ok).toBe(false)
})

it('rejects the old payload and attempts to override checkout fields', async () => {
  const fields = {
    address: wallet.address.toLowerCase(),
    defaultCrypto: 'ETH',
    namespace: 'eth',
  }
  expect((await post(fields)).ok).toBe(false)
  expect((await post({ ...(await signChallenge()), ...fields })).ok).toBe(false)
})

it.each([
  { isHuman: false, isBot: true },
  { isVerifiedBot: true },
  { bypassed: true },
  { isBot: undefined },
])('rejects BotID verdict %o at both steps', async (overrides) => {
  const verdict = { ...human, ...overrides }
  checkBotId.mockResolvedValueOnce(verdict)
  expect((await post(challenge)).ok).toBe(false)
  const proof = await signChallenge()
  checkBotId.mockResolvedValueOnce(verdict)
  expect((await post(proof)).ok).toBe(false)
})

it('fails closed on BotID errors, rate limits and missing credentials', async () => {
  checkBotId.mockRejectedValueOnce(new Error('Unavailable'))
  expect((await post(challenge)).ok).toBe(false)
  limit.mockResolvedValueOnce({ success: false })
  expect((await post(challenge)).ok).toBe(false)
  vi.stubEnv('ONRAMPER_PRIVATE_KEY', undefined)
  expect((await post(challenge)).ok).toBe(false)
})

it('rejects a signature from a different wallet', async () => {
  const proof = await signChallenge(privateKeyToAccount(generatePrivateKey()))
  expect((await post(proof)).ok).toBe(false)
})

it('requires on-chain verification for Safe approvals without signature bytes', async () => {
  await startCheckout()
  expect((await post({ signature: '0x' })).ok).toBe(false)
  await startCheckout()
  fetch.mockResolvedValueOnce(
    Response.json({ jsonrpc: '2.0', id: 1, result: '0x01' }),
  )
  expect((await post({ signature: '0x' })).ok).toBe(true)
})

it('requires the original browser session and IP even with a forwarded header', async () => {
  const proof = await signChallenge()
  headers.set('x-real-ip', '192.0.2.1')
  expect((await post(proof)).ok).toBe(false)
  headers.set('x-real-ip', ip)
  headers.delete('cookie')
  expect((await post(proof)).ok).toBe(false)
})

it('rejects unapproved hosts and missing trusted IPs', async () => {
  headers.set('host', 'other.example')
  headers.set('origin', 'https://other.example')
  expect((await post(challenge)).ok).toBe(false)
  headers.set('host', 'www.sushi.com')
  headers.set('origin', 'https://www.sushi.com')
  headers.delete('x-real-ip')
  expect((await post(challenge)).ok).toBe(false)
})
