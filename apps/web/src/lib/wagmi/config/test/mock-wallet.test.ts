import { connect, sendTransaction } from '@wagmi/core'
import { EvmChainId } from 'sushi/evm'
import { afterEach, expect, it, vi } from 'vitest'
import { createTestConfig } from './index'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('waits for a slow fork transaction hash without resubmitting', async () => {
  vi.useFakeTimers()
  const hash = `0x${'a'.repeat(64)}` as const
  const fetch = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
    const { id, method } = JSON.parse(String(init?.body))
    expect(method).toBe('eth_sendTransaction')
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 15_000)
      const signal = init?.signal
      signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(timer)
          reject(signal.reason)
        },
        { once: true },
      )
    })
    return Response.json({ jsonrpc: '2.0', id, result: hash })
  })
  vi.stubGlobal('fetch', fetch)

  const config = createTestConfig()
  const connector = config.connectors.find(({ id }) => id === 'mock')
  if (!connector) throw new Error('Expected the mock wallet connector')
  const chainId = EvmChainId.POLYGON
  await connect(config, { chainId, connector })

  const result = sendTransaction(config, {
    chainId,
    to: '0x0000000000000000000000000000000000000001',
    value: 1n,
  })
  await Promise.all([
    expect(result).resolves.toBe(hash),
    vi.advanceTimersByTimeAsync(15_000),
  ])
  expect(fetch).toHaveBeenCalledOnce()
})
