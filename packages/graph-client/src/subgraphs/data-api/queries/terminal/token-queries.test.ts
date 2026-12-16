import { readFileSync } from 'node:fs'
import { buildSchema, graphql, print } from 'graphql'
import { beforeEach, expect, it, vi } from 'vitest'
import { request } from '../../../../lib/request.js'
import type { TerminalPoolKey } from '../../terminal-pool-key.js'
import { getTerminalHolders } from './holders.js'
import { getTerminalHook } from './hook.js'
import { getTerminalTokenSecurity } from './token-security.js'

vi.mock('../../../../lib/request.js', () => ({ request: vi.fn() }))

const schema = buildSchema(
  readFileSync(new URL('../../schema.graphql', import.meta.url), 'utf8'),
)
const chainId = 4663
const address = '0x00000000000000000000000000000000000000AB'

beforeEach(() => {
  vi.mocked(request).mockReset()
})

function serveToken(token: (args: unknown) => unknown): void {
  serveTerminal({ token })
}

function serveTerminal(terminal: Record<string, unknown>): void {
  vi.mocked(request).mockImplementation(async ({ document, variables }) => {
    const result = await graphql({
      schema,
      source:
        typeof document === 'string' || document instanceof String
          ? String(document)
          : print(document),
      variableValues: { ...variables },
      rootValue: { terminal },
    })
    expect(result.errors).toBeUndefined()
    return result.data
  })
}

it('reads a page of holders with its requested cursor and preserves the snapshot shape', async () => {
  const snapshot = {
    holderCount: 55,
    supply: '1000',
    burned: '10',
    top10Balance: '750',
    streamCursor: null,
    holders: { endCursor: 'next', hasMore: true, nodes: [] },
  }
  const holders = vi.fn(() => snapshot)
  const token = vi.fn(() => ({ holders }))
  serveToken(token)

  await expect(
    getTerminalHolders({
      input: { chainId, token: address, first: 5, after: 'prev' },
    }),
  ).resolves.toEqual(snapshot)
  expect(token).toHaveBeenCalledWith(
    { chainId, address },
    undefined,
    expect.anything(),
  )
  expect(holders).toHaveBeenCalledWith(
    { first: 5, after: 'prev' },
    undefined,
    expect.anything(),
  )
})

it('reads security without fetching holders', async () => {
  const security = {
    verified: true,
    firstBuyers: { count: 100, holding: 25 },
    honeypot: {
      hookTrades: [
        {
          pool: 'pool',
          hook: address,
          buy: {
            succeeded: true,
            poolFee: 0.003,
            extraCost: 0,
            filled: 1,
            gasSensitive: null,
          },
          sell: null,
          blockNumberAdvanced: null,
        },
      ],
      status: 'HONEYPOT',
      reasons: ['SELL_BLOCKED'],
      buyTax: 0,
      sellTax: 0.75,
      transferTax: null,
      holdersChecked: 5,
      holdersBlocked: 4,
      buyers: 30,
      sellers: 2,
      powers: ['FEES'],
      proxy: 'EIP1967',
      rulesSource: null,
      blockNumber: '123',
      checkedAt: 1_700_000_000,
      override: null,
    },
  }
  const holders = vi.fn()
  serveToken(() => ({ security, holders }))

  await expect(
    getTerminalTokenSecurity({ chainId, token: address }),
  ).resolves.toEqual(security)
  expect(holders).not.toHaveBeenCalled()
})

it('preserves the unavailable-data results when the token is not registered', async () => {
  serveToken(() => null)

  await expect(
    getTerminalHolders({ input: { chainId, token: address } }),
  ).resolves.toBeNull()
  await expect(
    getTerminalTokenSecurity({ chainId, token: address }),
  ).resolves.toEqual({
    verified: null,
    firstBuyers: null,
    honeypot: null,
  })
})

it.each(['TerminalUniswapV4Pool', 'TerminalPancakeSwapInfinityPool'])(
  'reads pool effects and contract evidence for %s',
  async (__typename) => {
    const pool = `${chainId}:${address}:0x${'1'.repeat(64)}` as TerminalPoolKey
    const rate = [{ op: 'CONST', args: [], value: '3000' }]
    const hook = {
      address,
      description: 'Dynamic fee',
      streamCursor: 'cursor',
      charge: { currency: address, rate },
      swapFee: {
        lastRate: 500,
        nextRate: { zeroForOne: rate, oneForZero: rate },
      },
    }
    const info = {
      poolCount: 2,
      firstSeenBlock: '12',
      contract: {
        freshness: 'CURRENT',
        observedBlock: '123',
        observedAt: 1000,
        proxy: null,
        implementation: null,
        beacon: null,
        owner: { kind: 'ACCOUNT', address },
        sourceMatch: 'SOURCIFY_EXACT',
        codeHash: '0xab',
      },
    }
    serveTerminal({ pool: { __typename, hook }, hook: info })
    await expect(getTerminalHook({ chainId, pool, address })).resolves.toEqual({
      ...hook,
      info,
    })
    await expect(
      getTerminalHook({
        chainId,
        pool,
        address: '0x0000000000000000000000000000000000000001',
      }),
    ).resolves.toBeNull()
  },
)
