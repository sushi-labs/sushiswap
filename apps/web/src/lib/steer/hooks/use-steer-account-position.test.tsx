/** @vitest-environment jsdom */

import {
  QueryClient,
  QueryClientProvider,
  type UseQueryOptions,
  useQuery,
} from '@tanstack/react-query'
import { readContractsQueryKey } from '@wagmi/core/query'
import { act, useEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { EvmChainId, type EvmID } from 'sushi/evm'
import type { ContractFunctionParameters } from 'viem'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  useSteerAccountPosition,
  useSteerAccountPositions,
} from './use-steer-account-position'

type Contract = ContractFunctionParameters & { chainId?: EvmChainId }
type ContractResults = {
  result?: bigint | { amountToken0: bigint; amountToken1: bigint }
}[]

const readContracts = vi.hoisted(() =>
  vi.fn<(contracts: readonly Contract[]) => Promise<ContractResults>>(),
)

vi.mock('wagmi', () => ({
  useReadContracts: ({
    contracts,
    query,
  }: {
    contracts?: readonly Contract[]
    query: Pick<UseQueryOptions<ContractResults>, 'enabled' | 'select'>
  }) => {
    const queryKey = readContractsQueryKey({
      contracts,
      chainId: contracts?.[0]?.chainId,
    })

    return {
      ...useQuery({
        ...query,
        queryKey,
        queryFn: () => readContracts(contracts ?? []),
      }),
      queryKey,
    }
  },
}))

const chainId = EvmChainId.BASE
const account = '0x0000000000000000000000000000000000000001'
const vaultAddress = '0x0000000000000000000000000000000000000002'
const otherVaultAddress = '0x0000000000000000000000000000000000000003'
const vaultId: EvmID = `${chainId}:${vaultAddress}`
const otherVaultId: EvmID = `${chainId}:${otherVaultAddress}`

type Position = ReturnType<typeof useSteerAccountPosition>
type PositionOptions = Parameters<typeof useSteerAccountPosition>[0]

function PositionReader({
  onChange,
  ...options
}: PositionOptions & { onChange: (position: Position) => void }): null {
  const position = useSteerAccountPosition(options)

  useEffect(() => onChange(position), [onChange, position])

  return null
}

type PositionList = ReturnType<typeof useSteerAccountPositions>

function PositionsReader({
  vaultIds,
  onChange,
}: {
  vaultIds: EvmID[]
  onChange: (positions: PositionList) => void
}): null {
  const positions = useSteerAccountPositions({ account, vaultIds })

  useEffect(() => onChange(positions), [onChange, positions])

  return null
}

let root: Root
let queryClient: QueryClient

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  readContracts.mockReset()
  root = createRoot(document.createElement('div'))
  queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  })
})

afterEach(() => {
  act(() => root.unmount())
  queryClient.clear()
  vi.unstubAllGlobals()
})

it('refreshes the cached balance, share supply, and reserves for just the selected position after unmount', async () => {
  const onPosition = vi.fn<(position: Position) => void>()
  const onOtherPosition = vi.fn<(position: Position) => void>()
  let afterTransaction = false

  readContracts.mockImplementation(async (contracts) =>
    contracts.map(({ address, args, functionName }) => {
      const isUpdatedVault =
        afterTransaction &&
        (functionName === 'vaultBalancesByAddressWithFees'
          ? args?.[0]
          : address) === vaultAddress

      switch (functionName) {
        case 'balanceOf':
          return { result: isUpdatedVault ? 2n : 1n }
        case 'totalSupply':
          return { result: isUpdatedVault ? 20n : 10n }
        case 'vaultBalancesByAddressWithFees':
          return {
            result: isUpdatedVault
              ? { amountToken0: 300n, amountToken1: 400n }
              : { amountToken0: 100n, amountToken1: 200n },
          }
        default:
          throw new Error(`Unexpected contract call ${functionName}`)
      }
    }),
  )

  function renderPositions(): void {
    act(() => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <PositionReader
            account={account}
            vaultId={vaultId}
            onChange={onPosition}
          />
          <PositionReader
            account={account}
            vaultId={otherVaultId}
            onChange={onOtherPosition}
          />
        </QueryClientProvider>,
      )
    })
  }

  renderPositions()
  await act(async () => {
    await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0))
  })
  expect(readContracts).toHaveBeenCalledTimes(6)
  const currentPosition = onPosition.mock.lastCall?.[0]
  expect(currentPosition?.data).toMatchObject({
    token0Balance: 10n,
    token1Balance: 20n,
  })

  act(() => root.render(null))
  expect(
    queryClient
      .getQueryCache()
      .getAll()
      .every((query) => !query.isActive()),
  ).toBe(true)
  afterTransaction = true
  readContracts.mockClear()

  await currentPosition?.refetch()

  expect(readContracts).toHaveBeenCalledTimes(3)
  expect(readContracts.mock.calls.flatMap(([contracts]) => contracts)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        address: vaultAddress,
        functionName: 'balanceOf',
      }),
      expect.objectContaining({
        address: vaultAddress,
        functionName: 'totalSupply',
      }),
      expect.objectContaining({
        args: [vaultAddress],
        functionName: 'vaultBalancesByAddressWithFees',
      }),
    ]),
  )

  renderPositions()
  expect(onPosition.mock.lastCall?.[0].data).toMatchObject({
    steerTokenBalance: 2n,
    token0Balance: 30n,
    token1Balance: 40n,
  })
  expect(onOtherPosition.mock.lastCall?.[0].data).toMatchObject({
    steerTokenBalance: 1n,
    token0Balance: 10n,
    token1Balance: 20n,
  })
})

it('keeps readable positions when another held vault fails to return reserves', async () => {
  const onPositions = vi.fn<(positions: PositionList) => void>()

  readContracts.mockImplementation(async (contracts) =>
    contracts.map(({ args, functionName }) => {
      switch (functionName) {
        case 'balanceOf':
          return { result: 2n }
        case 'totalSupply':
          return { result: 10n }
        case 'vaultBalancesByAddressWithFees':
          if (args?.[0] === vaultAddress) return {}
          return { result: { amountToken0: 100n, amountToken1: 200n } }
        default:
          throw new Error(`Unexpected contract call ${functionName}`)
      }
    }),
  )

  act(() => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <PositionsReader
          vaultIds={[vaultId, otherVaultId]}
          onChange={onPositions}
        />
      </QueryClientProvider>,
    )
  })

  await act(async () => {
    await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0))
  })
  expect(onPositions.mock.lastCall?.[0]).toMatchObject({
    data: [{ id: otherVaultId, token0Balance: 20n, token1Balance: 40n }],
    isError: true,
    isLoading: false,
  })
})

it('resolves an empty vault catalog without reading contracts', () => {
  const onPositions = vi.fn<(positions: PositionList) => void>()

  act(() => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <PositionsReader vaultIds={[]} onChange={onPositions} />
      </QueryClientProvider>,
    )
  })

  expect(onPositions.mock.lastCall?.[0]).toMatchObject({
    data: [],
    isError: false,
    isLoading: false,
  })
  expect(readContracts).not.toHaveBeenCalled()
})
