'use client'

import { ExternalLinkIcon } from '@heroicons/react-v1/solid'
import type { PendingTokens } from '@sushiswap/graph-client/data-api/queries/token-list-submission'
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
  classNames,
  DataTableSortMenu,
  LinkExternal,
  List,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ResponsiveDataTable,
  SkeletonBox,
  SkeletonText,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import { XIcon } from '@sushiswap/ui/icons/x-icon'
import {
  type ColumnDef,
  flexRender,
  type Row,
  type SortingState,
} from '@tanstack/react-table'
import differenceInDays from 'date-fns/differenceInDays'
import { type ReactElement, Suspense, useMemo, useState } from 'react'
import { usePendingTokens } from 'src/lib/hooks/api/use-pending-token-listings'
import { TokenSecurityView } from 'src/lib/wagmi/components/token-security-view'
import { formatNumber, formatUSD, shortenAddress } from 'sushi'
import {
  type EvmAddress,
  type EvmChainId,
  EvmToken,
  getEvmChainById,
} from 'sushi/evm'
import { NavigationItems } from '../navigation-items'
import { getPendingTokenSecurity } from './token-security'

const EMPTY_TOKENS: PendingTokens = []

const SORT_OPTIONS = [
  { id: 'token', label: 'Token' },
  { id: 'tweet', label: 'Tweet' },
  { id: 'marketcapUSD', label: 'Market Cap' },
  { id: 'volumeUSD24h', label: 'Daily Volume' },
  { id: 'inQueue', label: 'Submission Date' },
  { id: 'holders', label: 'Holders' },
]

const COLUMNS: ColumnDef<PendingTokens[number], unknown>[] = [
  {
    id: 'token',
    header: 'Token',
    accessorFn: (row) => row.token.name,
    cell: (props) => (
      <div className="flex items-center gap-3 lg:gap-5">
        <Badge
          className="border-2 border-background rounded-full z-[11]"
          position="bottom-right"
          badgeContent={
            <NetworkIcon
              chainId={props.row.original.token.chainId}
              width={12}
              height={12}
            />
          }
        >
          <div className="h-8 w-8 rounded-full overflow-hidden border-2 ring-accent">
            <img
              src={props.row.original.logoUrl}
              width={32}
              height={32}
              alt={props.row.original.token.symbol}
            />
          </div>
        </Badge>
        <div className="flex min-w-0 flex-col gap-1 break-words">
          <span>
            {props.row.original.token.name}{' '}
            <span className="text-muted-foreground">
              ({props.row.original.token.symbol})
            </span>
          </span>
          <LinkExternal
            target="_blank"
            href={getEvmChainById(
              props.row.original.token.chainId as EvmChainId,
            )?.getTokenUrl(props.row.original.token.address as EvmAddress)}
          >
            <span className="flex items-center gap-1 flex-nowrap">
              {shortenAddress(props.row.original.token.address)}{' '}
              <ExternalLinkIcon width={14} height={14} />
            </span>
          </LinkExternal>
        </div>
      </div>
    ),
    meta: {
      body: {
        skeleton: <SkeletonText fontSize="lg" className="min-w-[175px]" />,
      },
    },
  },
  {
    id: 'tweet',
    header: 'Tweet',
    accessorFn: (row) => Boolean(row.tweetUrl),
    cell: (props) =>
      props.row.original.tweetUrl ? (
        <a
          target="_blank"
          rel="noreferrer"
          href={props.row.original.tweetUrl}
          aria-label="View tweet"
        >
          <XIcon width="20" height="20" />
        </a>
      ) : (
        <XIcon
          width="20"
          height="20"
          className="opacity-30 cursor-not-allowed"
        />
      ),
    meta: {
      body: {
        skeleton: <SkeletonText fontSize="lg" />,
      },
    },
  },
  {
    id: 'marketcapUSD',
    header: 'Market Cap',
    accessorFn: (row) => row.metrics.marketcapUSD,
    cell: (props) => formatUSD(props.row.original.metrics.marketcapUSD),
    meta: {
      body: {
        skeleton: <SkeletonText fontSize="lg" />,
      },
    },
  },
  {
    id: 'volumeUSD24h',
    header: 'Daily Volume',
    accessorFn: (row) => row.metrics.volumeUSD24h,
    cell: (props) => formatUSD(props.row.original.metrics.volumeUSD24h),
    meta: {
      body: {
        skeleton: <SkeletonText fontSize="lg" />,
      },
    },
  },
  {
    id: 'inQueue',
    header: 'In Queue',
    accessorFn: (row) => row.createdAt,
    cell: (props) =>
      `${differenceInDays(
        new Date(),
        new Date(props.row.original.createdAt * 1000),
      )} days`,
    meta: {
      body: {
        skeleton: <SkeletonText fontSize="lg" />,
      },
    },
  },
  {
    id: 'holders',
    header: 'Holders',
    accessorFn: (row) => row.metrics.holders,
    cell: (props) => formatNumber(props.row.original.metrics.holders),
    meta: {
      body: {
        skeleton: <SkeletonText fontSize="lg" />,
      },
    },
  },
  {
    id: 'status',
    header: 'Status',
    cell: (props) => {
      const [trigger, content] = useMemo(
        () => [
          <button
            key="trigger"
            type="button"
            className={classNames(
              'whitespace-nowrap',
              props.row.original.reasoning.length > 0
                ? 'underline decoration-dotted'
                : '',
            )}
          >
            {props.row.original.reasoning.length} detail
            {props.row.original.reasoning.length !== 1 ? 's' : ''}
          </button>,
          <Card key="card">
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="max-h-[75vh] overflow-hidden">
              <ul className="text-sm">
                {props.row.original.reasoning.map((reason, i) => (
                  <li key={`reason-${i}`}>{reason}</li>
                ))}
              </ul>
              <List className="!pt-0 overflow-hidden">
                <List.Control className="!overflow-y-auto">
                  <TokenSecurityView
                    token={
                      new EvmToken({
                        ...props.row.original.token,
                        address: props.row.original.token.address as EvmAddress,
                        chainId: props.row.original.token.chainId as EvmChainId,
                      })
                    }
                    isTokenSecurityLoading={false}
                    showDeFi={false}
                    tokenSecurity={getPendingTokenSecurity(
                      props.row.original.security,
                    )}
                  />
                </List.Control>
              </List>
            </CardContent>
          </Card>,
        ],
        [props.row.original],
      )

      return (
        <Popover>
          <PopoverTrigger
            onClick={(e) => e.stopPropagation()}
            asChild
            className="cursor-pointer"
          >
            {trigger}
          </PopoverTrigger>
          <PopoverContent
            side="right"
            className="!p-0 max-w-[calc(100vw-2rem)] w-fit"
          >
            {content}
          </PopoverContent>
        </Popover>
      )
    },
    meta: {
      body: {
        skeleton: <SkeletonText fontSize="lg" />,
      },
    },
  },
]

function renderMobileToken(row: Row<PendingTokens[number]>): ReactElement {
  const [token, ...details] = row.getVisibleCells()

  return (
    <Card className="p-4">
      {flexRender(token.column.columnDef.cell, token.getContext())}
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        {details.map((cell) => {
          const { header } = cell.column.columnDef

          return (
            <div key={cell.id} className="min-w-0">
              <dt className="text-xs text-muted-foreground">
                {typeof header === 'string' ? header : cell.column.id}
              </dt>
              <dd>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </dd>
            </div>
          )
        })}
      </dl>
    </Card>
  )
}

export default function PendingTokenListingPage() {
  const { data = EMPTY_TOKENS, isLoading } = usePendingTokens()

  const [sorting, setSorting] = useState<SortingState>([])

  return (
    <>
      <Container
        maxWidth="7xl"
        className="px-4 h-[200px] shrink-0 flex flex-col justify-center gap-2"
      >
        <h1 className="text-4xl font-bold">Pending List</h1>
        <p className="text-sm text-muted-foreground max-w-[600px]">
          Tokens not approved will be deleted after 7 days. You may resubmit
          later if there is meaningful progress. Approvals are not guaranteed.
        </p>
      </Container>
      <NavigationItems />
      <div className="bg-background border-t border-accent h-full">
        <Container maxWidth="7xl" className="px-4 py-10">
          <Card className="!border-transparent !bg-transparent lg:!border-accent lg:!bg-secondary">
            <CardHeader className="!flex-row flex-wrap items-center justify-between gap-3 !space-y-0 !px-0 lg:!px-6">
              <CardTitle>
                {isLoading ? (
                  <div className="!w-28 !h-[18px]">
                    <SkeletonText />
                  </div>
                ) : (
                  <span>
                    Pending Tokens{' '}
                    <span className="text-muted-foreground">
                      ({data.length})
                    </span>
                  </span>
                )}
              </CardTitle>
              <DataTableSortMenu
                label="pending tokens"
                options={SORT_OPTIONS}
                sorting={sorting}
                onSortingChange={setSorting}
                className="lg:hidden"
              />
            </CardHeader>
            <Suspense fallback={<SkeletonBox className="h-40 lg:m-4" />}>
              <ResponsiveDataTable
                sorting={sorting}
                onSortingChange={setSorting}
                loading={isLoading}
                columns={COLUMNS}
                data={data}
                desktop={{ estimateSize: 72 }}
                mobile={{ rowRenderer: renderMobileToken }}
              />
            </Suspense>
          </Card>
        </Container>
      </div>
    </>
  )
}
