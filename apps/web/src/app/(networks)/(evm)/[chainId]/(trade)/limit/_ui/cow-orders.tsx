'use client'

import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import {
  Button,
  Chip,
  DataTableVirtual,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  IconButton,
  List,
  Message,
  MobileTable,
  Tabs,
  TabsList,
  TabsTrigger,
  useBreakpoint,
} from '@sushiswap/ui'
import { type Cell, type ColumnDef, flexRender } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { NetworkFilter } from 'src/app/(networks)/_ui/user-portfolio/portfolio-tokens/network-filter'
import {
  COW_LIMIT_CHAIN_IDS,
  type CowLimitChainId,
} from 'src/lib/swap/cow/chains'
import { type EvmAddress, getEvmChainById } from 'sushi/evm'
import { type CowOrderSelection, getCowLimitColumns } from './cow-limit-columns'
import { CowOrderDetails } from './cow-order-details'
import {
  type CowOrderNetwork,
  type CowOrderRow,
  useCowOrders,
} from './use-cow-orders'

type CowOrderFilter = 'open' | 'history'

interface CowOrdersProps {
  chainId: CowLimitChainId
  owner?: EvmAddress
  onEdit(order: CowOrderRow): void
  disabled: boolean
}

export function CowOrders(props: CowOrdersProps): React.JSX.Element {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button fullWidth size="xl" variant="ghost">
          View Orders
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] min-w-0 grid-cols-1 overflow-y-auto scroll md:!max-w-[52rem] md:max-lg:!px-4">
        <CowOrdersContent
          {...props}
          onEdit={(order) => {
            setOpen(false)
            props.onEdit(order)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function CowOrdersContent({
  chainId,
  owner,
  onEdit,
  disabled,
}: CowOrdersProps): React.JSX.Element {
  const [filter, setFilter] = useState<CowOrderFilter>('open')
  const [network, setNetwork] = useState<CowOrderNetwork>('All')
  const [networkMenuOpen, setNetworkMenuOpen] = useState(false)
  const [selection, setSelection] = useState<CowOrderSelection>()
  const { isMd } = useBreakpoint('md')
  const showOpen = filter === 'open'

  const {
    orders: visible,
    openCount,
    openCounts,
    loading,
    failedChains,
    retry,
    hasNextPage,
    fetchingNextPage,
    loadMore,
  } = useCowOrders({ owner, network, showOpen, networkMenuOpen })
  const selected = selection
    ? visible.find(
        (order) =>
          order.chainId === selection.chainId && order.uid === selection.uid,
      )
    : undefined
  const columns = useMemo(
    () =>
      getCowLimitColumns({
        showOpen,
        disabled,
        onSelect: setSelection,
      }),
    [showOpen, disabled],
  )
  const showTable = loading || visible.length > 0
  const showEmpty = !showTable && !failedChains.length && !hasNextPage

  return (
    <>
      <DialogHeader>
        <DialogTitle className="!text-2xl flex items-center gap-2">
          {selected && (
            <IconButton
              icon={ArrowLeftIcon}
              name="Back to orders"
              size="sm"
              variant="ghost"
              onClick={() => setSelection(undefined)}
            />
          )}
          {selected ? 'Limit order details' : 'Limit Orders'}
        </DialogTitle>
        <DialogDescription className={selected ? 'sr-only' : undefined}>
          {selected
            ? 'Review order amounts, price, and fills.'
            : 'Track fills and manage your limit orders.'}
        </DialogDescription>
      </DialogHeader>
      {selected ? (
        <CowOrderDetails
          key={`${selected.chainId}:${selected.uid}`}
          formChainId={chainId}
          order={selected}
          reviewCancellation={selection?.action === 'cancel'}
          onEdit={onEdit}
          disabled={disabled}
        />
      ) : (
        <>
          <div className="flex items-end justify-between gap-2 border-b border-accent">
            <Tabs
              value={filter}
              onValueChange={(value) => {
                setSelection(undefined)
                setFilter(value === 'history' ? 'history' : 'open')
              }}
            >
              <TabsList
                variant="underline"
                className="!border-0"
                aria-label="Filter orders"
              >
                <TabsTrigger
                  variant="underline"
                  className="min-w-16 text-sm tabular-nums"
                  value="open"
                >
                  {openCount ? `Active (${openCount})` : 'Active'}
                </TabsTrigger>
                <TabsTrigger
                  variant="underline"
                  className="text-sm"
                  value="history"
                >
                  History
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <NetworkFilter
              showNetworkName
              options={['All', ...COW_LIMIT_CHAIN_IDS]}
              selectedChainId={network}
              onOpenChange={setNetworkMenuOpen}
              renderOptionSuffix={(option) =>
                owner && <ActiveOrderCount count={openCounts[option]} />
              }
              onSelectChainId={(value) => {
                setSelection(undefined)
                setNetwork(value)
              }}
              triggerClassName="mb-1 !h-8 !min-h-8 !rounded-full"
            />
          </div>
          {!owner ? (
            <OrderListMessage>
              Connect your wallet to view orders.
            </OrderListMessage>
          ) : (
            <>
              {failedChains.length > 0 && (
                <Message variant="destructive" size="sm" role="alert">
                  Unable to refresh orders on{' '}
                  {failedChains
                    .map((id) => getEvmChainById(id).name)
                    .join(', ')}
                  . Orders may be missing or out of date.{' '}
                  <Button variant="link" size="xs" onClick={retry}>
                    Retry
                  </Button>
                </Message>
              )}
              {/* Reserve two desktop rows or one mobile card for short lists. */}
              {(showTable || showEmpty) && (
                <div
                  aria-busy={loading}
                  className="grid min-h-[min(60dvh,19rem)] grid-cols-1 md:min-h-[min(60dvh,13rem)]"
                >
                  {showEmpty ? (
                    <OrderListMessage>
                      {showOpen
                        ? 'No open orders found.'
                        : 'No past orders found.'}
                    </OrderListMessage>
                  ) : isMd ? (
                    <DataTableVirtual
                      columns={columns}
                      data={visible}
                      loading={loading}
                      state={{
                        pagination: {
                          pageIndex: 0,
                          pageSize: Math.max(visible.length, 1),
                        },
                      }}
                      scrollClassName="-mt-3 max-h-[60dvh] scroll [&_tbody_td]:py-3.5"
                      thClassName="first:!pl-0 last:!pr-0"
                      skeletonRowCount={2}
                      estimateSize={89}
                    />
                  ) : (
                    <MobileTable
                      columns={columns}
                      data={visible}
                      isLoading={loading}
                      sorting={[]}
                      isExpandedOverride
                      hideExpand
                      rowRenderer={(row) => (
                        <MobileOrder cells={row.getVisibleCells()} />
                      )}
                      skeleton={
                        <div
                          className="max-h-[60dvh] overflow-hidden pb-3"
                          role="status"
                          aria-label="Loading orders"
                        >
                          <MobileOrder cells={columns} />
                        </div>
                      }
                      scrollClassName="max-h-[60dvh] !min-h-0 overflow-y-auto scroll"
                    />
                  )}
                </div>
              )}
              {hasNextPage && (
                <Button
                  variant="secondary"
                  loading={fetchingNextPage}
                  onClick={loadMore}
                >
                  Load more orders
                </Button>
              )}
            </>
          )}
        </>
      )}
    </>
  )
}

function ActiveOrderCount({ count }: { count?: number }): React.JSX.Element {
  return (
    <Chip variant={count ? 'pink' : 'ghost'} className="ml-auto tabular-nums">
      {count ?? '—'} active
    </Chip>
  )
}

function MobileOrder({
  cells,
}: {
  cells: Cell<CowOrderRow, unknown>[] | ColumnDef<CowOrderRow>[]
}): React.JSX.Element {
  return (
    <List.Control className="grid grid-flow-row-dense grid-cols-2 gap-3 p-4 text-sm font-medium">
      {cells.map((cell) => {
        const column = 'column' in cell ? cell.column.columnDef : cell
        const { id, header } = column
        const compact = id === 'price' || id === 'time'
        return (
          <div key={id} className={compact ? 'min-w-0' : 'col-span-2'}>
            {compact && typeof header === 'string' && (
              <div className="mb-1 text-xs text-muted-foreground">{header}</div>
            )}
            {'column' in cell
              ? flexRender(column.cell, cell.getContext())
              : column.meta?.body?.skeleton}
          </div>
        )
      })}
    </List.Control>
  )
}

function OrderListMessage({
  children,
}: {
  children: string
}): React.JSX.Element {
  return (
    <List.Control className="grid place-items-center p-4 text-sm text-muted-foreground">
      {children}
    </List.Control>
  )
}
