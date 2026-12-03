'use client'

import { ExternalLinkIcon } from '@heroicons/react-v1/solid'
import type { ApprovedCommunityTokens } from '@sushiswap/graph-client/data-api/queries/token-list-submission'
import {
  Badge,
  Card,
  CardHeader,
  CardTitle,
  Container,
  DataTableSortMenu,
  LinkExternal,
  ResponsiveDataTable,
  SkeletonBox,
  SkeletonCircle,
  SkeletonText,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import type { ColumnDef, SortingState } from '@tanstack/react-table'
import { Suspense, useState } from 'react'
import { useApprovedCommunityTokens } from 'src/lib/hooks/api/use-approved-community-tokens'
import { getChainById, shortenAddress } from 'sushi'
import { NavigationItems } from '../navigation-items'

const EMPTY_TOKENS: ApprovedCommunityTokens = []

const SORT_OPTIONS = [
  { id: 'chain', label: 'Network' },
  { id: 'name', label: 'Name' },
  { id: 'symbol', label: 'Symbol' },
]

const COLUMNS: ColumnDef<ApprovedCommunityTokens[number], unknown>[] = [
  {
    id: 'chain',
    header: 'Network',
    accessorFn: (row) => row.chainId,
    cell: (props) => (
      <span className="break-words">
        {getChainById(props.row.original.chainId).name}
      </span>
    ),
    meta: { body: { skeleton: <SkeletonText fontSize="lg" /> } },
  },
  {
    id: 'logo',
    header: 'Logo',
    cell: (props) => (
      <div className="flex">
        <Badge
          className="border-2 border-background rounded-full z-[11]"
          position="bottom-right"
          badgeContent={
            <NetworkIcon
              chainId={props.row.original.chainId}
              width={12}
              height={12}
            />
          }
        >
          <div className="h-8 w-8 rounded-full overflow-hidden border-2 ring-accent">
            <img
              src={props.row.original.logoUrl ?? undefined}
              width={32}
              height={32}
              alt={props.row.original.symbol}
            />
          </div>
        </Badge>
      </div>
    ),
    meta: {
      body: {
        skeleton: <SkeletonCircle radius={32} />,
      },
    },
  },
  {
    id: 'name',
    header: 'Name',
    accessorFn: (row) => row.name,
    cell: (props) => (
      <span className="break-words">{props.row.original.name}</span>
    ),
    meta: {
      body: {
        skeleton: <SkeletonText fontSize="lg" />,
      },
    },
  },
  {
    id: 'symbol',
    header: 'Symbol',
    accessorFn: (row) => row.symbol,
    cell: (props) => (
      <span className="break-words">{props.row.original.symbol}</span>
    ),
    meta: {
      body: {
        skeleton: <SkeletonText fontSize="lg" />,
      },
    },
  },
  {
    id: 'address',
    header: 'Address',
    cell: (props) => (
      <div className="flex flex-nowrap gap-1">
        <span className="break-all lg:hidden">
          {shortenAddress(props.row.original.address)}
        </span>
        <span className="hidden lg:block">{props.row.original.address}</span>
        <LinkExternal
          aria-label={`View ${props.row.original.symbol} on the block explorer`}
          target="_blank"
          href={getChainById(props.row.original.chainId)?.getTokenUrl(
            props.row.original.address,
          )}
        >
          <ExternalLinkIcon className="w-4 h-4" />
        </LinkExternal>
      </div>
    ),
    meta: {
      body: {
        skeleton: <SkeletonText fontSize="lg" />,
      },
    },
  },
]

export default function ApprovedTokensPage() {
  const { data = EMPTY_TOKENS, isLoading } = useApprovedCommunityTokens()

  const [sorting, setSorting] = useState<SortingState>([])

  return (
    <>
      <Container
        maxWidth="7xl"
        className="px-4 h-[200px] shrink-0 flex flex-col justify-center gap-2"
      >
        <h1 className="text-4xl font-bold">Approved List</h1>
        <p className="text-sm text-muted-foreground">
          Approved community tokens.
        </p>
      </Container>
      <NavigationItems />
      <div className="bg-background border-t border-accent h-full">
        <Container maxWidth="7xl" className="px-4 py-10">
          <Card className="!border-transparent !bg-transparent lg:!border-accent lg:!bg-secondary">
            <CardHeader className="!flex-row flex-wrap items-center justify-between gap-3 !space-y-0 !px-0 lg:!px-6">
              <CardTitle>Last 25 Approved Tokens</CardTitle>
              <DataTableSortMenu
                label="approved tokens"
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
                desktop={{ estimateSize: 64 }}
                mobile={{ isExpandedOverride: true, hideExpand: true }}
              />
            </Suspense>
          </Card>
        </Container>
      </div>
    </>
  )
}
