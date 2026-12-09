'use client'

import {
  getSushiV4Burns,
  getSushiV4Mints,
  getSushiV4Swaps,
  type SushiV4LiquidityChanges,
  type SushiV4Swaps,
  type V4Pool,
} from '@sushiswap/graph-client/data-api'
import { FormattedNumber, SkeletonText } from '@sushiswap/ui'
import { useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import formatDistance from 'date-fns/formatDistance'
import { type ReactElement, useMemo, useState } from 'react'
import { formatUSD, shortenAddress } from 'sushi'
import { getEvmChainById } from 'sushi/evm'
import {
  type PoolTransactionFilter,
  PoolTransactionsCard,
} from '~evm/[chainId]/pool/_ui/pool-transactions-card'

type Transaction = SushiV4Swaps[number] | SushiV4LiquidityChanges[number]

const fetchByFilter = {
  Swap: getSushiV4Swaps,
  Mint: getSushiV4Mints,
  Burn: getSushiV4Burns,
}

const skeletonMeta = {
  body: { skeleton: <SkeletonText fontSize="lg" /> },
}

function getColumns(
  pool: V4Pool,
  filter: PoolTransactionFilter,
): ColumnDef<Transaction>[] {
  const isSwap = filter === 'Swap'
  const headers = isSwap ? ['Amount in', 'Amount out'] : ['Token 0', 'Token 1']

  const amountColumns = ([0, 1] as const).map(
    (index): ColumnDef<Transaction> => ({
      id: index === 0 ? 'amounts_in' : 'amount_out',
      header: headers[index],
      cell: ({ row: { original } }) => {
        // Swap amounts are signed from the pool's perspective.
        const zeroFirst =
          !isSwap ||
          Number(original.amount0) > 0 ||
          Number(original.amount1) < 0
        const showToken0 = index === (zeroFirst ? 0 : 1)
        const amount = Number(showToken0 ? original.amount0 : original.amount1)
        const currency = showToken0 ? pool.token0 : pool.token1

        return (
          <span>
            <FormattedNumber number={Math.abs(amount).toPrecision(6)} />{' '}
            {currency.symbol}
          </span>
        )
      },
      meta: skeletonMeta,
    }),
  )

  return [
    {
      id: 'sender',
      header: 'Maker',
      cell: ({ row: { original } }) =>
        original.origin ? shortenAddress(original.origin) : '—',
      meta: skeletonMeta,
    },
    ...amountColumns,
    {
      id: 'amountUSD',
      header: 'Amount (USD)',
      cell: ({ row: { original } }) =>
        original.amountUSD === null ? '—' : formatUSD(original.amountUSD),
      meta: skeletonMeta,
    },
    {
      id: 'time',
      header: 'Time',
      cell: ({ row: { original } }) =>
        formatDistance(original.transaction.timestamp * 1000, new Date(), {
          addSuffix: true,
        }),
      meta: skeletonMeta,
    },
  ]
}

export function PoolTransactionsV4({ pool }: { pool: V4Pool }): ReactElement {
  const [filter, setFilter] = useState<PoolTransactionFilter>('Swap')
  const columns = useMemo(() => getColumns(pool, filter), [pool, filter])
  const { chainId, address: poolId } = pool
  const { data, isLoading, isError } = useQuery({
    queryKey: ['poolTransactionsV4', chainId, poolId, filter],
    queryFn: async () =>
      (await fetchByFilter[filter]({ chainId, poolId })).toSorted(
        (a, b) =>
          b.transaction.timestamp - a.transaction.timestamp ||
          b.logIndex - a.logIndex,
      ),
    refetchInterval: 60_000,
  })
  const chain = getEvmChainById(chainId)

  return (
    <PoolTransactionsCard
      columns={columns}
      transactions={data}
      isLoading={isLoading}
      isError={isError && !data}
      filter={filter}
      onFilterChange={setFilter}
      getTransactionUrl={(event) =>
        chain.getTransactionUrl(event.transaction.id)
      }
    />
  )
}
