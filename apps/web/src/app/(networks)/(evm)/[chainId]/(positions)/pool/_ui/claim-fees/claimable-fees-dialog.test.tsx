/** @vitest-environment jsdom */

import type { V4Position } from '@sushiswap/graph-client/data-api'
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  type Row,
  useReactTable,
} from '@tanstack/react-table'
import {
  act,
  type ComponentProps,
  cloneElement,
  createContext,
  isValidElement,
  type MouseEvent,
  type PropsWithChildren,
  type ReactNode,
  useContext,
  useState,
} from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { ConcentratedLiquidityPositionWithV3Pool } from 'src/lib/wagmi/hooks/positions/types'
import type { Amount, TxHashFor } from 'sushi'
import {
  type EvmAddress,
  EvmChainId,
  type EvmCurrency,
  EvmNative,
  EvmToken,
  getEvmChainById,
  NonfungiblePositionManager,
  Position,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_POSITION_MANAGER,
  type SushiSwapV3ChainId,
  SushiSwapV3Pool,
} from 'sushi/evm'
import { zeroAddress } from 'viem'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  type ClaimableFees,
  ClaimableFeesDialog,
} from './claimable-fees-dialog'
import { getV4FeeSummary, type V4FeeSummary } from './claimable-v4-fees'

const mocks = vi.hoisted(() => ({
  usePositions: vi.fn(),
  v4Review: vi.fn(),
  account: '0x0000000000000000000000000000000000000001',
  sendTransaction:
    vi.fn<
      (request: { chainId: EvmChainId }) => Promise<TxHashFor<EvmChainId>>
    >(),
  useReceipt: vi.fn(),
  waitForReceipt: vi.fn(),
  invalidateQueries: vi.fn(),
  refetchBalances: vi.fn(),
  mobile: false,
  receiptStatus: 'pending' as 'pending' | 'success',
}))

vi.mock('wagmi', () => ({
  useConnection: () => ({
    address: mocks.account,
    isConnecting: false,
    chain: { id: EvmChainId.ETHEREUM },
  }),
  useCall: () => ({ isError: false }),
  usePublicClient: () => ({ waitForTransactionReceipt: mocks.waitForReceipt }),
  useWaitForTransactionReceipt: mocks.useReceipt,
  useSendTransaction: ({
    mutation,
  }: {
    mutation: { onSuccess: (hash: TxHashFor<EvmChainId>) => void }
  }) => {
    const [data, setData] = useState<TxHashFor<EvmChainId>>()
    const [isPending, setPending] = useState(false)
    return {
      data,
      isPending,
      mutateAsync: async (request: { chainId: EvmChainId }) => {
        setPending(true)
        try {
          const hash = await mocks.sendTransaction(request)
          setData(hash)
          mutation.onSuccess(hash)
          return hash
        } finally {
          setPending(false)
        }
      },
    }
  },
}))
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries }),
}))
vi.mock('@sushiswap/notifications', () => ({
  createErrorToast: vi.fn(),
  createToast: vi.fn(),
}))
vi.mock('src/lib/logger', () => ({ logger: { error: vi.fn() } }))
vi.mock('src/lib/wagmi/errors', () => ({ isUserRejectedError: () => false }))
vi.mock('src/lib/hooks/use-token-amount-dollar-values', () => ({
  useTokenAmountDollarValues: ({ amounts }: { amounts: unknown[] }) =>
    amounts.map(() => 1),
}))
vi.mock('~evm/_common/ui/balance-provider/use-refetch-balances', () => ({
  useRefetchBalances: () => ({ refetchChain: mocks.refetchBalances }),
}))
vi.mock(
  'src/lib/wagmi/hooks/positions/hooks/use-concentrated-liquidity-positions',
  () => ({
    useConcentratedLiquidityPositions: mocks.usePositions,
  }),
)
vi.mock(
  '~evm/_common/ui/price-provider/price-provider/use-multi-chain-prices',
  () => ({
    useMultiChainPrices: () => ({ data: undefined, isLoading: false }),
  }),
)
vi.mock('~evm/[chainId]/pool/_ui/v4-claim-fees-dialog', () => ({
  V4ClaimFeesDialogContent: (props: unknown) => {
    mocks.v4Review(props)
    return null
  },
}))
vi.mock('src/lib/wagmi/systems/checker/connect', () => ({
  Connect: ({ children }: PropsWithChildren) => children,
}))
vi.mock('src/lib/wagmi/systems/checker/network', () => ({
  Network: ({ children }: PropsWithChildren) => children,
}))
vi.mock('./claimable-fees-chain-cell', () => ({
  ClaimableFeesChainCell: ({
    original,
    showProtocol,
  }: Row<ClaimableFees> & { showProtocol?: boolean }) => (
    <span>
      {original.chainId} {showProtocol ? original.protocol.toUpperCase() : ''}
    </span>
  ),
}))
vi.mock('./claimable-fees-amount-cell', () => ({
  ClaimableFeesAmountCell: ({ original }: Row<ClaimableFees>) =>
    original.totalFeesUSD,
}))
vi.mock('@sushiswap/ui/icons/check-mark-icon', () => ({
  CheckMarkIcon: () => null,
}))
vi.mock('@sushiswap/ui/icons/failed-mark-icon', () => ({
  FailedMarkIcon: () => null,
}))

vi.mock('@sushiswap/ui', async () => {
  const { buttonVariants } = await import(
    '../../../../../../../../../../../packages/ui/src/components/button'
  )
  const Context = createContext({
    open: false,
    setOpen: (_open: boolean): void => {},
  })

  function Wrapper({ children }: PropsWithChildren): ReactNode {
    return children
  }

  function childWithClick(
    children: ReactNode,
    onClick?: (event: MouseEvent<HTMLElement>) => void,
  ): ReactNode {
    return isValidElement<{
      onClick?: (event: MouseEvent<HTMLElement>) => void
    }>(children)
      ? cloneElement(children, {
          onClick: (event) => {
            children.props.onClick?.(event)
            if (!event.defaultPrevented) onClick?.(event)
          },
        })
      : null
  }

  function Table({
    data,
    columns,
    rowRenderer,
  }: {
    data: ClaimableFees[]
    columns: ColumnDef<ClaimableFees, unknown>[]
    rowRenderer?: (row: Row<ClaimableFees>, content: ReactNode) => ReactNode
  }): ReactNode {
    const table = useReactTable({
      data,
      columns,
      getCoreRowModel: getCoreRowModel(),
      autoResetPageIndex: false,
    })
    return table.getRowModel().rows.map((row) => {
      const content = row
        .getVisibleCells()
        .map((cell) => (
          <div key={cell.id}>
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </div>
        ))
      return (
        <div
          key={row.id}
          data-chain={row.original.chainId}
          data-protocol={row.original.protocol}
        >
          {rowRenderer ? rowRenderer(row, content) : content}
        </div>
      )
    })
  }

  return {
    buttonVariants,
    Dialog: ({
      children,
      open,
      onOpenChange,
    }: PropsWithChildren<{
      open?: boolean
      onOpenChange?: (open: boolean) => void
    }>) => {
      const [localOpen, setLocalOpen] = useState(false)
      return (
        <Context.Provider
          value={{
            open: open ?? localOpen,
            setOpen: onOpenChange ?? setLocalOpen,
          }}
        >
          {children}
        </Context.Provider>
      )
    },
    DialogTrigger: ({
      children,
      asChild,
    }: PropsWithChildren<{ asChild?: boolean }>) => {
      const { setOpen } = useContext(Context)
      return asChild ? (
        childWithClick(children, () => setOpen(true))
      ) : (
        <button type="button" onClick={() => setOpen(true)}>
          {children}
        </button>
      )
    },
    DialogClose: ({
      children,
      asChild,
    }: PropsWithChildren<{ asChild?: boolean }>) => {
      const { setOpen } = useContext(Context)
      function close(event: MouseEvent<HTMLElement>): void {
        if (!event.defaultPrevented) setOpen(false)
      }
      return asChild ? (
        childWithClick(children, close)
      ) : (
        <button type="button" onClick={close}>
          {children}
        </button>
      )
    },
    DialogContent: ({ children }: PropsWithChildren) => {
      const { open, setOpen } = useContext(Context)
      return open ? (
        <div role="dialog">
          <button type="button" onClick={() => setOpen(false)}>
            Dismiss
          </button>
          {children}
        </div>
      ) : null
    },
    Button: ({
      children,
      onClick,
      asChild,
      type,
    }: PropsWithChildren<{
      onClick?: (event: MouseEvent<HTMLElement>) => void
      asChild?: boolean
      type?: 'button' | 'submit' | 'reset'
    }>) =>
      asChild ? (
        childWithClick(<div>{children}</div>, onClick)
      ) : (
        <button type={type} onClick={onClick}>
          {children}
        </button>
      ),
    LinkInternal: ({
      children,
      href,
      className,
      onClick,
    }: ComponentProps<'a'>) => (
      <a
        href={href}
        className={className}
        onClick={(event) => {
          onClick?.(event)
          event.preventDefault()
        }}
      >
        {children}
      </a>
    ),
    DataTableVirtual: (props: ComponentProps<typeof Table>) => (
      <div data-layout="desktop">
        <Table {...props} />
      </div>
    ),
    MobileTable: (props: ComponentProps<typeof Table>) => (
      <div data-layout="mobile">
        <Table {...props} />
      </div>
    ),
    useBreakpoint: () => ({ isMd: !mocks.mobile }),
    DialogDescription: Wrapper,
    DialogFooter: Wrapper,
    DialogHeader: Wrapper,
    DialogTitle: Wrapper,
    Message: Wrapper,
    Dots: Wrapper,
    Currency: { Icon: () => null },
    Switch: () => null,
    Loader: () => null,
    SkeletonBox: () => null,
    SkeletonCircle: () => null,
    SkeletonText: () => null,
    classNames: (...values: unknown[]) => values.filter(Boolean).join(' '),
  }
})

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const transactionHash =
  '0x1111111111111111111111111111111111111111111111111111111111111111'
const successMessage = 'You successfully claimed fees from all your positions'
const account = '0x0000000000000000000000000000000000000001'
const v4ChainId = EvmChainId.ROBINHOOD
const v4PoolId =
  '0xabababababababababababababababababababababababababababababababab'

function v4Position(
  tokenId: bigint,
  liquidity: bigint,
  pendingFees: V4Position['pendingFees'],
): V4Position {
  const native = EvmNative.fromChainId(v4ChainId)
  const wrapped = native.wrap()
  return {
    id: tokenId.toString(),
    chainId: v4ChainId,
    tokenId,
    positionManager: SUSHISWAP_V4_CL_POSITION_MANAGER[v4ChainId],
    holder: account,
    tickLower: -100,
    tickUpper: 100,
    liquidity,
    amount0: 0n,
    amount1: 0n,
    amountUSD: 0,
    inRange: false,
    createdAt: 0,
    pendingFees,
    pool: {
      poolId: v4PoolId,
      poolManager: SUSHISWAP_V4_CL_POOL_MANAGER[v4ChainId],
      currency0: zeroAddress,
      currency1: wrapped.address,
      symbol0: native.symbol,
      symbol1: wrapped.symbol,
      decimals0: native.decimals,
      decimals1: wrapped.decimals,
      hooks: zeroAddress,
      parameters: '0x0',
      tickSpacing: 10,
      fee: { __typename: 'TerminalStaticFee', rate: 500 },
    },
  }
}

function position(
  chainId: SushiSwapV3ChainId,
  fees = 1n,
): ConcentratedLiquidityPositionWithV3Pool {
  const pool = new SushiSwapV3Pool(
    EvmNative.fromChainId(chainId).wrap(),
    new EvmToken({
      chainId,
      address: account,
      decimals: 18,
      name: 'Test Token',
      symbol: 'TEST',
    }),
    3000,
    2n ** 96n,
    1n,
    0,
  )
  const liquidity = new Position({
    pool,
    tickLower: -60,
    tickUpper: 60,
    liquidity: 1n,
  })
  return {
    id: '1',
    address: SushiSwapV3Pool.getAddress(pool.token0, pool.token1, pool.fee),
    chainId,
    tokenId: 1n,
    nonce: 0n,
    operator: zeroAddress,
    fee: pool.fee,
    fees: [fees, 0n],
    token0: pool.token0,
    token1: pool.token1,
    liquidity: liquidity.liquidity,
    tickLower: liquidity.tickLower,
    tickUpper: liquidity.tickUpper,
    feeGrowthInside0LastX128: 0n,
    feeGrowthInside1LastX128: 0n,
    tokensOwed0: fees,
    tokensOwed1: 0n,
    pool,
    position: { position: liquidity, positionUSD: 0, unclaimedUSD: 0 },
  }
}

describe.each(['desktop', 'mobile'])('ClaimableFeesDialog (%s)', (layout) => {
  let container: HTMLDivElement
  let root: Root

  function render(
    chains: SushiSwapV3ChainId[],
    claimed?: SushiSwapV3ChainId,
  ): void {
    mocks.usePositions.mockReturnValue({
      data: chains.map((chainId) =>
        position(chainId, chainId === claimed ? 0n : 1n),
      ),
      isInitialLoading: false,
    })
    act(() => root.render(<ClaimableFeesDialog />))
  }

  function renderV4(
    positions: V4Position[],
    owner: EvmAddress = account,
  ): V4FeeSummary {
    const summary = getV4FeeSummary({
      chainId: v4ChainId,
      owner,
      positions,
      getPrice: () => 1,
    })
    act(() =>
      root.render(
        <ClaimableFeesDialog
          v4={{ summary, isLoading: false, isError: false }}
        />,
      ),
    )
    return summary
  }

  function click(label: string, parent: ParentNode = container): void {
    const button = Array.from(parent.querySelectorAll('button')).find(
      (element) => element.textContent === label,
    )
    if (!button) throw new Error(`Missing button: ${label}`)
    act(() => button.click())
  }

  function row(chainId: EvmChainId): Element {
    const element = container.querySelector(`[data-chain="${chainId}"]`)
    if (!element) throw new Error(`Missing row: ${chainId}`)
    return element
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.account = account
    mocks.sendTransaction.mockResolvedValue(transactionHash)
    mocks.waitForReceipt.mockResolvedValue({ status: 'success' })
    mocks.useReceipt.mockImplementation(
      ({ hash }: { hash?: TxHashFor<EvmChainId> }) => ({
        status: hash ? mocks.receiptStatus : 'pending',
      }),
    )
    vi.spyOn(
      NonfungiblePositionManager,
      'collectCallParameters',
    ).mockReturnValue({ calldata: '0x', value: '0x00' })
    mocks.mobile = layout === 'mobile'
    mocks.receiptStatus = 'pending'
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.restoreAllMocks()
  })

  it('uses the V4 list and preserves the reviewed owner and fee amounts after refresh', () => {
    const open = v4Position(1n, 10n, { amount0: 1n, amount1: 2n })
    const closed = v4Position(2n, 0n, { amount0: 3n, amount1: 0n })
    const noFees = v4Position(3n, 10n, { amount0: 0n, amount1: 0n })
    renderV4([open, closed, noFees, open])
    click('Claim Fees')

    const v4Row = row(v4ChainId)
    expect(v4Row.querySelector('a')?.getAttribute('href')).toBe(
      '/robinhood/pool?tab=v4',
    )
    expect(mocks.usePositions).not.toHaveBeenCalled()
    click('Claim Fees', v4Row)
    expect(mocks.v4Review).toHaveBeenCalledOnce()
    const review = mocks.v4Review.mock.lastCall?.[0]
    expect(review).toMatchObject({
      owner: account,
      chainId: v4ChainId,
      positions: [
        { tokenId: 1n, poolId: v4PoolId },
        { tokenId: 2n, poolId: v4PoolId },
      ],
    })
    expect(
      review.amounts.map((amount: Amount<EvmCurrency>) => [
        amount.currency.isNative,
        amount.amount,
      ]),
    ).toEqual([
      [true, 4n],
      [false, 2n],
    ])

    mocks.account = '0x0000000000000000000000000000000000000002'
    renderV4([], '0x0000000000000000000000000000000000000002')

    expect(container.querySelector('[data-chain]')).toBeNull()
    expect(mocks.v4Review).toHaveBeenLastCalledWith(review)
  })

  it('uses supplied V3 and V4 claims for the same network', () => {
    const getV3Price = vi.fn(() => 0.4)
    const summary = getV4FeeSummary({
      chainId: v4ChainId,
      owner: account,
      positions: [v4Position(1n, 10n, { amount0: 1n, amount1: 0n })],
      getPrice: () => 1,
    })
    act(() =>
      root.render(
        <ClaimableFeesDialog
          v3={{
            positions: [position(v4ChainId, 10n ** 18n)],
            getPrice: getV3Price,
            isLoading: false,
            isError: false,
          }}
          v4={{ summary, isLoading: false, isError: false }}
        />,
      ),
    )
    click('Claim Fees')

    const v3Row = container.querySelector('[data-protocol="v3"]')
    const v4Row = container.querySelector('[data-protocol="v4"]')
    if (!v3Row || !v4Row) throw new Error('Missing claim rows')
    expect(v3Row.textContent).toContain('V3')
    expect(v3Row.textContent).toContain('0.4')
    expect(v4Row.textContent).toContain('V4')
    expect(v3Row.querySelector('a')?.getAttribute('href')).toBe(
      '/robinhood/pool?tab=v3',
    )
    expect(v4Row.querySelector('a')?.getAttribute('href')).toBe(
      '/robinhood/pool?tab=v4',
    )
    expect(mocks.usePositions).not.toHaveBeenCalled()
    expect(getV3Price).toHaveBeenCalledOnce()

    click('Claim Fees', v3Row)
    expect(container.textContent).toContain('Claim V3 Fees')
    const review = container.querySelectorAll('[role="dialog"]')[1]
    click('Dismiss', review)
    click('Claim Fees', v4Row)
    expect(mocks.v4Review).toHaveBeenCalledOnce()
  })

  it('shows an incomplete total and lets the user claim known fees', () => {
    const known = v4Position(1n, 10n, {
      amount0: 10n ** 18n,
      amount1: 0n,
    })
    const unread = v4Position(2n, 10n, null)
    const summary = renderV4([known, unread])

    expect(summary.totalFeesUSD).toBeNull()
    expect(summary.claim?.totalFeesUSD).toBe(1)
    click('Claim Fees')
    expect(container.textContent).toContain(
      'Some position fees are unavailable',
    )

    click('Claim Fees', row(v4ChainId))
    expect(mocks.v4Review).toHaveBeenCalledWith(
      expect.objectContaining({
        positions: [{ tokenId: 1n, poolId: v4PoolId }],
        amounts: [expect.objectContaining({ amount: 10n ** 18n })],
      }),
    )
  })

  it('shows unavailable fees when every fee read fails', () => {
    const summary = renderV4([v4Position(1n, 10n, null)])

    expect(summary.totalFeesUSD).toBeNull()
    expect(summary.claim).toBeUndefined()
    click('Claim Fees')
    expect(container.textContent).toContain('Couldn’t load claimable fees.')
    expect(container.textContent).not.toContain('Claimable Fees (0)')
    expect(container.querySelector('[data-chain]')).toBeNull()
  })

  it.each([
    {
      chains: [EvmChainId.ETHEREUM, EvmChainId.POLYGON],
      claimed: EvmChainId.ETHEREUM,
    },
    {
      chains: [EvmChainId.ETHEREUM, EvmChainId.POLYGON],
      claimed: EvmChainId.POLYGON,
    },
    { chains: [EvmChainId.ETHEREUM], claimed: EvmChainId.ETHEREUM },
  ])(
    'preserves confirmation after chain $claimed disappears from $chains',
    async ({ chains, claimed }) => {
      render(chains)
      click('Claim Fees')
      click('Claim Fees', row(claimed))
      await act(async () => click('Claim'))
      const transactionUrl = container
        .querySelector('a[target="_blank"]')
        ?.getAttribute('href')
      expect(transactionUrl).toContain('0x111111')

      render(chains, claimed)
      expect(container.querySelector(`[data-chain="${claimed}"]`)).toBeNull()
      expect(
        container.querySelector('a[target="_blank"]')?.getAttribute('href'),
      ).toBe(transactionUrl)

      mocks.receiptStatus = 'success'
      render(chains, claimed)
      expect(mocks.useReceipt).toHaveBeenLastCalledWith({
        chainId: claimed,
        hash: transactionHash,
      })
      expect(container.textContent).toContain(successMessage)
      click('Close')
      expect(container.textContent).not.toContain(successMessage)

      render(chains)
      const nextChain = chains.find((chainId) => chainId !== claimed) ?? claimed
      click('Claim Fees', row(nextChain))
      expect(container.textContent).toContain(
        `On ${getEvmChainById(nextChain).name}`,
      )
      expect(mocks.useReceipt).toHaveBeenLastCalledWith({
        chainId: nextChain,
        hash: undefined,
      })
    },
  )

  it('keeps the next review open when a dismissed wallet request finishes', async () => {
    let resolveSend: ((hash: TxHashFor<EvmChainId>) => void) | undefined
    mocks.sendTransaction.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveSend = resolve
      }),
    )
    render([EvmChainId.ETHEREUM, EvmChainId.POLYGON])
    click('Claim Fees')
    click('Claim Fees', row(EvmChainId.ETHEREUM))
    click('Claim')
    expect(mocks.sendTransaction).toHaveBeenCalledOnce()
    const review = container.querySelectorAll('[role="dialog"]')[1]
    click('Dismiss', review)
    click('Claim Fees', row(EvmChainId.POLYGON))

    await act(async () => resolveSend?.(transactionHash))
    expect(container.textContent).toContain('Claim V3 Fees')
    expect(container.textContent).toContain(
      `On ${getEvmChainById(EvmChainId.POLYGON).name}`,
    )
    expect(container.textContent).not.toContain('Confirming')
    expect(mocks.useReceipt).toHaveBeenLastCalledWith({
      chainId: EvmChainId.POLYGON,
      hash: undefined,
    })
  })

  it('switches mounted tables while the fee list stays open', () => {
    const chains = [EvmChainId.ETHEREUM, EvmChainId.POLYGON]
    render(chains)
    click('Claim Fees')

    for (const mobile of [mocks.mobile, !mocks.mobile, mocks.mobile]) {
      mocks.mobile = mobile
      render(chains)
      expect(container.querySelectorAll('[role="dialog"]')).toHaveLength(1)
      expect(container.querySelectorAll('[data-layout]')).toHaveLength(1)
      const table = container.querySelector(
        `[data-layout="${mobile ? 'mobile' : 'desktop'}"]`,
      )
      expect(table?.querySelectorAll('[data-chain]')).toHaveLength(2)
      expect(row(EvmChainId.ETHEREUM)).toBeTruthy()
      expect(row(EvmChainId.POLYGON)).toBeTruthy()
    }
  })

  it('preserves the active claim when the table layout changes', async () => {
    const chains = [EvmChainId.ETHEREUM, EvmChainId.POLYGON]
    render(chains)
    click('Claim Fees')
    click('Claim Fees', row(EvmChainId.ETHEREUM))
    await act(async () => click('Claim'))
    const transactionUrl = container
      .querySelector('a[target="_blank"]')
      ?.getAttribute('href')
    expect(transactionUrl).toContain('0x111111')

    mocks.mobile = !mocks.mobile
    render(chains)
    expect(container.textContent).toContain('Confirming')
    expect(
      container.querySelector('a[target="_blank"]')?.getAttribute('href'),
    ).toBe(transactionUrl)
    expect(mocks.useReceipt).toHaveBeenLastCalledWith({
      chainId: EvmChainId.ETHEREUM,
      hash: transactionHash,
    })

    mocks.receiptStatus = 'success'
    mocks.mobile = !mocks.mobile
    render(chains, EvmChainId.ETHEREUM)
    expect(container.textContent).toContain(successMessage)
    expect(mocks.useReceipt).toHaveBeenLastCalledWith({
      chainId: EvmChainId.ETHEREUM,
      hash: transactionHash,
    })
  })

  it.each([
    { chainId: EvmChainId.ETHEREUM, destination: '/ethereum/pool?tab=v3' },
    { chainId: EvmChainId.POLYGON, destination: '/polygon/pool?tab=v3' },
  ])(
    'makes the full View Positions link clickable and closes before navigating to $destination',
    ({ chainId, destination }) => {
      window.history.replaceState(null, '', '/ethereum/pool?tab=v3')
      render([chainId])
      click('Claim Fees')
      const link = row(chainId).querySelector('a')
      if (!link) throw new Error('Missing View Positions link')
      expect(link.getAttribute('href')).toBe(destination)
      expect([...link.classList]).toEqual(
        expect.arrayContaining([
          'w-full',
          'h-[36px]',
          'px-3',
          'transition-all',
        ]),
      )
      expect(link.closest('button')).toBeNull()
      expect(link.querySelector('a, button')).toBeNull()
      act(() => link.click())
      expect(container.querySelector('[role="dialog"]')).toBeNull()
    },
  )
})
