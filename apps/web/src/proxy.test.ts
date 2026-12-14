import { unstable_getResponseFromNextConfig } from 'next/experimental/testing/server'
import { NextRequest } from 'next/server'
import { EvmChainId } from 'sushi/evm'
import { MvmChainId } from 'sushi/mvm'
import { SVM_USDC, SvmChainId } from 'sushi/svm'
import { describe, expect, it } from 'vitest'
import nextConfig from '../next.config.mjs'
import { proxy } from './proxy'

async function request(path: string): Promise<Response> {
  return proxy(new NextRequest(`http://localhost:3000${path}`))
}

describe('landing page routing', () => {
  it('serves the main site root without redirecting to swap', async () => {
    const response = await unstable_getResponseFromNextConfig({
      url: 'https://sushi.com/',
      headers: { host: 'sushi.com' },
      nextConfig,
    })

    expect(response.headers.has('location')).toBe(false)
  })
})

describe('pool routing with a saved network', () => {
  it.each([
    [EvmChainId.MANTLE, '/explore', '/ethereum/explore/pools'],
    [EvmChainId.MANTLE, '/pools', '/ethereum/explore/pools'],
    [EvmChainId.MANTLE, '/pool', '/ethereum/pool'],
    [EvmChainId.MANTLE, '/swap', '/mantle/swap'],
    [EvmChainId.BASE, '/pools', '/base/explore/pools'],
  ] as const)('routes %s on %s to %s', async (chainId, path, destination) => {
    const req = new NextRequest(`http://localhost:3000${path}`)
    req.cookies.set('wagmi.store', JSON.stringify({ state: { chainId } }))
    const response = await proxy(req)
    expect(response.headers.get('location')).toBe(
      `http://localhost:3000${destination}`,
    )
  })
})

describe('legacy limit order routes', () => {
  it.each([
    [undefined, '/ethereum/limit-legacy'],
    [747474, '/katana/limit-legacy'],
  ])(
    'redirects legacy orders using the existing chain preference (%s)',
    async (chainId, destination) => {
      const req = new NextRequest('http://localhost:3000/limit-legacy')
      if (chainId !== undefined) {
        req.cookies.set('wagmi.store', JSON.stringify({ state: { chainId } }))
      }
      const response = await proxy(req)
      expect(response.headers.get('location')).toBe(
        `http://localhost:3000${destination}`,
      )
    },
  )

  it('rewrites chain keys and preserves token parameters', async () => {
    const response = await request('/base/limit-legacy?token0=NATIVE')
    expect(response.headers.get('x-middleware-rewrite')).toBe(
      'http://localhost:3000/8453/limit-legacy?token0=NATIVE',
    )
  })
})

describe('vaults URL rewrites', () => {
  it.each([
    ['ethereum', '1'],
    ['base', '8453'],
  ])('rewrites the %s vaults route to the chain ID', async (network, id) => {
    const response = await request(`/${network}/vaults?tab=my-vaults`)
    const rewrite = new URL(response.headers.get('x-middleware-rewrite') ?? '')

    expect(rewrite.pathname).toBe(`/${id}/vaults`)
    expect(rewrite.searchParams.get('tab')).toBe('my-vaults')
  })

  it('preserves the address and search params when rewriting a vault detail', async () => {
    const address = '0x0000000000000000000000000000000000000001'
    const response = await request(`/base/vaults/${address}?action=deposit`)
    const rewrite = new URL(response.headers.get('x-middleware-rewrite') ?? '')

    expect(rewrite.pathname).toBe(`/8453/vaults/${address}`)
    expect(rewrite.searchParams.get('action')).toBe('deposit')
  })

  it('preserves the perps vaults route', async () => {
    const response = await request('/perps/vaults')

    expect(response.headers.has('x-middleware-rewrite')).toBe(false)
  })
})

describe('retired Aptos routes', () => {
  it.each([
    'https://sushi.com/aptos',
    'https://sushi.com/aptos/swap',
    'https://sushi.com/aptos/pool/add',
    `https://sushi.com/${MvmChainId.APTOS}/swap`,
    'https://aptos.sushi.com/',
    'https://aptos.sushi.com/explore/pools',
  ])('redirects %s to the main swap page', async (url) => {
    const response = await unstable_getResponseFromNextConfig({
      url,
      headers: { host: new URL(url).host },
      nextConfig,
    })

    expect(response.status).toBe(308)
    expect(response.headers.get('location')).toBe('https://sushi.com/swap')
  })

  it('keeps the main swap URL out of the Aptos redirect', async () => {
    const response = await unstable_getResponseFromNextConfig({
      url: 'https://sushi.com/swap',
      headers: { host: 'sushi.com' },
      nextConfig,
    })

    expect(response.headers.has('location')).toBe(false)
  })

  it('redirects the unqualified swap route to Ethereum with a stale Aptos cookie', async () => {
    const req = new NextRequest('http://localhost:3000/swap')
    req.cookies.set(
      'wagmi.store',
      JSON.stringify({ state: { chainId: MvmChainId.APTOS } }),
    )
    const response = await proxy(req)
    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/ethereum/swap',
    )
  })
})

describe('swap URL validation', () => {
  it.each([
    'token0=NATIVE&token1=NATIVE&chainId1=42161',
    'token0=0x1234&token1=0x1234&chainId0=8453&chainId1=42161',
    'token0=NATIVE&token1=NATIVE&chainId0=8453&chainId1=1',
    'token0=NATIVE&token1=NATIVE&chainId0=invalid&chainId1=42161',
  ])('preserves equal token parameters across networks: %s', async (search) => {
    const response = await request(`/ethereum/swap?${search}`)
    expect(response.status).toBe(200)
    const rewrite = new URL(response.headers.get('x-middleware-rewrite') ?? '')
    expect(rewrite.pathname).toBe('/1/swap')
    expect(rewrite.searchParams.get('token0')).toBe(
      new URLSearchParams(search).get('token0'),
    )
    expect(rewrite.searchParams.get('token1')).toBe(
      new URLSearchParams(search).get('token1'),
    )
  })

  it.each([
    'token0=NATIVE&token1=NATIVE',
    'token0=0xABCD&token1=0xabcd',
    'token0=NATIVE&token1=NATIVE&chainId0=8453&chainId1=8453',
    'token0=NATIVE&token1=NATIVE&chainId0=8453',
    'token0=NATIVE&token1=NATIVE&chainId0=invalid&chainId1=invalid',
    'token0=NATIVE&token1=NATIVE&chainId0=8453&chainId1=invalid',
    `token0=NATIVE&token1=NATIVE&chainId0=${MvmChainId.APTOS}&chainId1=${MvmChainId.APTOS}`,
  ])(
    'still removes duplicate tokens on the effective same chain: %s',
    async (search) => {
      const response = await request(`/ethereum/swap?${search}&referrer=keep`)
      expect(response.status).toBe(307)
      const redirect = new URL(response.headers.get('location') ?? '')
      expect(redirect.pathname).toBe('/ethereum/swap')
      expect(redirect.searchParams.has('token0')).toBe(false)
      expect(redirect.searchParams.has('token1')).toBe(false)
      expect(redirect.searchParams.get('referrer')).toBe('keep')
    },
  )

  it.each(['solana', 'ethereum'])(
    'preserves distinct Solana address casing on the %s entry route',
    async (network) => {
      const token = SVM_USDC[SvmChainId.SOLANA].address
      const search = new URLSearchParams({
        chainId0: String(SvmChainId.SOLANA),
        chainId1: String(SvmChainId.SOLANA),
        token0: token,
        token1: token.toLowerCase(),
      })
      const response = await request(`/${network}/swap?${search}`)
      expect(response.status).toBe(200)
      expect(response.headers.has('location')).toBe(false)
    },
  )

  it('removes exact duplicate Solana addresses', async () => {
    const token = SVM_USDC[SvmChainId.SOLANA].address
    const response = await request(
      `/solana/swap?token0=${token}&token1=${token}`,
    )
    expect(response.status).toBe(307)
  })

  it('preserves legacy cross-chain-route duplicate-network redirects', async () => {
    const response = await request(
      '/ethereum/cross-chain-swap?chainId1=1&token0=NATIVE&token1=0x1234&referrer=keep',
    )
    expect(response.status).toBe(307)
    const redirect = new URL(response.headers.get('location') ?? '')
    expect(redirect.searchParams.toString()).toBe('referrer=keep')
  })
})
