import { createHash, randomUUID } from 'node:crypto'
import { isIP } from 'node:net'
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import { ipAddress } from '@vercel/functions'
import { checkBotId } from 'botid/server'
import { type NextRequest, NextResponse } from 'next/server'
import { signWidgetUrlV2 } from 'src/lib/onramper/sign-widget-url-v2'
import { rateLimit } from 'src/lib/rate-limit'
import { publicClientConfig } from 'src/lib/wagmi/config/viem'
import { type EvmAddress, EvmChainId, isEvmAddress } from 'sushi/evm'
import { createPublicClient, getAddress, type Hex } from 'viem'
import { z } from 'zod'

const SESSION_COOKIE = '__Host-onramper'
const CHALLENGE_TTL = 300
const headers = { 'Cache-Control': 'private, no-store' }

const inputSchema = z.union([
  z.strictObject({ address: z.string().refine(isEvmAddress) }),
  z.strictObject({
    // Safe can return empty bytes for messages approved on chain.
    signature: z.custom<Hex>(
      (value) =>
        typeof value === 'string' &&
        value.length <= 2 + 2 * 16_384 &&
        /^0x(?:[0-9a-fA-F]{2})*$/.test(value),
    ),
  }),
])

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

function walletMessage(
  hostname: string,
  address: EvmAddress,
  session: string,
): string {
  return [
    `Verify your wallet on ${hostname} to buy ETH on Ethereum with Onramper.`,
    'This signature does not authorize a transaction.',
    `Wallet: ${address}`,
    `Nonce: ${sha256(session)}`,
  ].join('\n')
}

function reject(status: number): Response {
  return new Response(null, { status, headers })
}

export async function POST(request: NextRequest): Promise<Response> {
  const apiKey = process.env.ONRAMPER_API_KEY?.trim()
  const privateKey = process.env.ONRAMPER_PRIVATE_KEY
  if (!apiKey || !privateKey || process.env.VERCEL !== '1') return reject(503)

  const staging = apiKey.startsWith('pk_test_')
  const hostname =
    process.env.VERCEL_ENV === 'preview' && staging
      ? process.env.VERCEL_URL
      : 'www.sushi.com'
  const ip = ipAddress(request)
  if (
    !hostname ||
    request.headers.get('host') !== hostname ||
    request.headers.get('origin') !== `https://${hostname}` ||
    !ip ||
    !isIP(ip)
  ) {
    return reject(403)
  }

  const input = inputSchema.safeParse(await request.json().catch(() => null))
  if (!input.success) return reject(400)

  try {
    const bot = await checkBotId({ advancedOptions: { checkLevel: 'basic' } })
    if (
      bot.isHuman !== true ||
      bot.isBot !== false ||
      bot.isVerifiedBot !== false ||
      bot.bypassed !== false
    )
      return reject(403)

    const limit = rateLimit(Ratelimit.slidingWindow(10, '1 m'))
    if (!limit) return reject(503)
    const endUserIpHash = sha256(ip)
    const ipLimit = await limit.limit(`onramper:ip:${endUserIpHash}`)
    // Upstash returns a zero limit on timeout.
    if (!ipLimit.success || !ipLimit.limit) return reject(429)

    const redis = Redis.fromEnv()
    const prefix = `onramper:${hostname}:${endUserIpHash}`
    if ('address' in input.data) {
      const address = getAddress(input.data.address)
      const session = randomUUID()
      await redis.set(`${prefix}:${session}`, address, { ex: CHALLENGE_TTL })
      const response = NextResponse.json(
        { message: walletMessage(hostname, address, session) },
        { headers },
      )
      response.cookies.set(SESSION_COOKIE, session, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        path: '/',
        maxAge: CHALLENGE_TTL,
      })
      return response
    }

    const session = z
      .uuid()
      .safeParse(request.cookies.get(SESSION_COOKIE)?.value)
    if (!session.success) return reject(403)
    // Consume the challenge atomically. Only the stored wallet can receive funds.
    const address = await redis.getdel(`${prefix}:${session.data}`)
    if (typeof address !== 'string' || !isEvmAddress(address))
      return reject(403)

    const client = createPublicClient(publicClientConfig[EvmChainId.ETHEREUM])
    const verified = await client.verifyMessage({
      address,
      message: walletMessage(hostname, address, session.data),
      signature: input.data.signature,
      mode: 'eoa',
    })
    if (!verified) return reject(403)
    const walletLimit = await limit.limit(`onramper:wallet:${sha256(address)}`)
    if (!walletLimit.success || !walletLimit.limit) return reject(429)

    const url = new URL(
      signWidgetUrlV2({
        baseUrl: staging
          ? 'https://buy.onramper.dev'
          : 'https://buy.onramper.com',
        privateKeyPem: privateKey.replaceAll(String.raw`\n`, '\n'),
        fields: {
          apiKey,
          defaultCrypto: 'ETH',
          onlyCryptos: 'ETH',
          wallets: `eth:${address}`,
          isAddressEditable: 'false',
          endUserIpHash,
        },
      }),
    )
    url.searchParams.set('themeName', 'sushi')
    return Response.json({ url: url.toString() }, { headers })
  } catch {
    return reject(503)
  }
}
