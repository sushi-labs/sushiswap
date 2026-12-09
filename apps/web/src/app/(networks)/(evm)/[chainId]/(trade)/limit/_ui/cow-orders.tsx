'use client'

import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import {
  Button,
  DataTableVirtual,
  Dialog,
  DialogContent,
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
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import ms from 'ms'
import { useMemo, useState } from 'react'
import type { CowLimitChainId } from 'src/lib/swap/cow/chains'
import { isCowOrderOpen } from 'src/lib/swap/cow/order'
import {
  getCowOrdersPage,
  getOpenCowOrders,
} from 'src/lib/swap/cow/order-history'
import {
  getCowOpenOrdersQueryKey,
  getCowOrdersQueryKey,
} from 'src/lib/swap/cow/query-keys'
import type { CowOrder } from 'src/lib/swap/cow/schema'
import type { EvmAddress } from 'sushi/evm'
import { getCowLimitColumns } from './cow-limit-columns'
import { CowOrderDetails } from './cow-order-details'

type CowOrderFilter = 'open' | 'history'

interface CowOrdersProps {
  chainId: CowLimitChainId
  owner?: EvmAddress
  onEdit(order: CowOrder): void
  disabled: boolean
}

// Fetch all open orders, including those beyond the first history page.
function useOpenCowOrders({
  chainId,
  owner,
}: Pick<CowOrdersProps, 'chainId' | 'owner'>) {
  return useQuery({
    queryKey: getCowOpenOrdersQueryKey(chainId, owner),
    queryFn: () => {
      if (!owner) throw new Error('Connect a wallet to view orders')
      return getOpenCowOrders({ chainId, owner })
    },
    enabled: Boolean(owner),
    refetchInterval: ms('20s'),
    retry: 1,
  })
}

function useCowOrderHistory({
  chainId,
  owner,
  enabled,
}: Pick<CowOrdersProps, 'chainId' | 'owner'> & { enabled: boolean }) {
  return useInfiniteQuery({
    queryKey: getCowOrdersQueryKey(chainId, owner),
    queryFn: ({ pageParam }) => {
      if (!owner) throw new Error('Connect a wallet to view orders')
      return getCowOrdersPage({ chainId, owner, offset: pageParam })
    },
    initialPageParam: 0,
    getNextPageParam: (page) => page.nextOffset,
    enabled: Boolean(owner && enabled),
    refetchInterval: ms('20s'),
    retry: 1,
  })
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
      <DialogContent
        className="max-h-[85dvh] min-w-0 overflow-y-auto scroll md:!max-w-3xl"
        aria-describedby={undefined}
      >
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
  const [selectedUid, setSelectedUid] = useState<CowOrder['uid']>()
  const { isMd } = useBreakpoint('md')
  const showOpen = filter === 'open'

  const open = useOpenCowOrders({ chainId, owner })
  const history = useCowOrderHistory({ chainId, owner, enabled: !showOpen })
  const query = showOpen ? open : history
  const visible = useMemo(
    () =>
      showOpen
        ? (open.data ?? [])
        : (history.data?.pages
            .flatMap((page) => page.orders)
            .filter((order) => !isCowOrderOpen(order)) ?? []),
    [showOpen, open.data, history.data],
  )
  const selected = selectedUid
    ? visible.find((order) => order.uid === selectedUid)
    : undefined
  const columns = useMemo(
    () =>
      getCowLimitColumns({
        chainId,
        showOpen,
        onSelect: (order) => setSelectedUid(order.uid),
      }),
    [chainId, showOpen],
  )
  const openCount = open.data?.length ?? 0
  const loading =
    query.isPending || (query.isFetching && !query.isFetchedAfterMount)
  const showTable = loading || visible.length > 0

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
              onClick={() => setSelectedUid(undefined)}
            />
          )}
          {selected ? 'Limit order details' : 'Your limit orders'}
        </DialogTitle>
      </DialogHeader>
      {selected ? (
        <CowOrderDetails
          key={selected.uid}
          chainId={chainId}
          order={selected}
          onEdit={onEdit}
          disabled={disabled}
        />
      ) : (
        <>
          <Tabs
            value={filter}
            onValueChange={(value) => {
              setSelectedUid(undefined)
              setFilter(value === 'history' ? 'history' : 'open')
            }}
          >
            <TabsList aria-label="Filter orders">
              <TabsTrigger value="open">
                {openCount ? `Open (${openCount})` : 'Open'}
              </TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>
          </Tabs>
          {!owner ? (
            <OrderListMessage>
              Connect your wallet to view orders.
            </OrderListMessage>
          ) : (
            <>
              {query.isError && (
                <Message variant="destructive" size="sm" role="alert">
                  Unable to refresh CoW orders. Displayed statuses may be out of
                  date.{' '}
                  <Button
                    variant="link"
                    size="xs"
                    onClick={() => void query.refetch()}
                  >
                    Retry
                  </Button>
                </Message>
              )}
              {!showTable && !query.isError && (
                <OrderListMessage>
                  {showOpen ? 'No open orders found.' : 'No past orders found.'}
                </OrderListMessage>
              )}
              {showTable &&
                (isMd ? (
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
                    scrollClassName="max-h-[60dvh] scroll"
                    estimateSize={56}
                  />
                ) : (
                  <MobileTable
                    columns={columns}
                    data={visible}
                    isLoading={loading}
                    sorting={[]}
                    isExpandedOverride
                    hideExpand
                    scrollClassName="max-h-[60dvh] !min-h-0 overflow-y-auto scroll"
                  />
                ))}
              {!showOpen && history.hasNextPage && (
                <Button
                  variant="secondary"
                  loading={history.isFetchingNextPage}
                  onClick={() => void history.fetchNextPage()}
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

function OrderListMessage({
  children,
}: {
  children: string
}): React.JSX.Element {
  return (
    <List.Control className="p-4 text-sm text-muted-foreground">
      {children}
    </List.Control>
  )
}
