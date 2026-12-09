import { print } from 'graphql'
import { request } from 'src/lib/request.js'
import { EvmChainId } from 'sushi/evm'
import { expect, it, vi } from 'vitest'
import { getV4Positions, V4PositionsQuery } from './positions.js'

vi.mock('src/lib/request.js', () => ({ request: vi.fn() }))

it('requests pending fees for the Sushi deployment on every page', async () => {
  const requestMock = vi.mocked(request)
  const chainId = EvmChainId.ROBINHOOD
  const holder = '0x0000000000000000000000000000000000000001'
  requestMock
    .mockResolvedValueOnce({
      terminal: {
        positions: { nodes: [], hasMore: true, endCursor: 'page-2' },
      },
    })
    .mockResolvedValueOnce({
      terminal: { positions: { nodes: [], hasMore: false } },
    })

  await expect(getV4Positions({ chainId, holder })).resolves.toEqual([])

  const query = print(V4PositionsQuery)
  expect(query).toContain('deployments: $deployments')
  expect(query).toContain('pendingFees: true')
  expect(requestMock.mock.calls.map(([request]) => request.variables)).toEqual([
    { chainId, holder, deployments: ['sushi-v4-robinhood'], after: null },
    { chainId, holder, deployments: ['sushi-v4-robinhood'], after: 'page-2' },
  ])
})
