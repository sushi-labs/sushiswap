import { print } from 'graphql'
import { request } from 'src/lib/request.js'
import { EvmChainId } from 'sushi/evm'
import { zeroAddress } from 'viem'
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

it('preserves hook addresses and distinguishes fixed fees from hook-set fees', async () => {
  const holder = '0x0000000000000000000000000000000000000001'
  const address = '0x0000000000000000000000000000000000000002'
  const nodes = [
    { fee: 0, hook: null },
    { fee: 500, hook: { address, capabilities: ['BLOCK_SWAPS'] } },
    { fee: 0, hook: { address, capabilities: ['SET_SWAP_FEE'] } },
  ].map((pool, index) => ({
    token: { tokenId: String(index + 1), holder },
    liquidity: '1',
    amount0: '1',
    amount1: '1',
    pool: { protocolPoolId: '0x01', token0: {}, token1: {}, ...pool },
  }))
  vi.mocked(request).mockResolvedValueOnce({
    terminal: { positions: { nodes, hasMore: false } },
  })

  const positions = await getV4Positions({
    chainId: EvmChainId.ROBINHOOD,
    holder,
  })
  expect(positions.map(({ pool }) => pool)).toMatchObject([
    { hooks: zeroAddress, fee: { __typename: 'TerminalStaticFee', rate: 0 } },
    { hooks: address, fee: { __typename: 'TerminalStaticFee', rate: 500 } },
    { hooks: address, fee: { __typename: 'TerminalDynamicFee' } },
  ])
})
