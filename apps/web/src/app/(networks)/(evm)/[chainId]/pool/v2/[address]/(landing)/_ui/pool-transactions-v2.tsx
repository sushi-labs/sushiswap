'use client'

import {
  getSushiV2Burns,
  getSushiV2Mints,
  getSushiV2Swaps,
  type RawV2Pool,
  type V2Pool,
} from '@sushiswap/graph-client/data-api'
import { useQuery } from '@tanstack/react-query'
import { type FC, useMemo, useState } from 'react'
import {
  type EvmAddress,
  getEvmChainById,
  isSushiSwapV2ChainId,
  type SushiSwapV2ChainId,
} from 'sushi/evm'
import type { Hex } from 'viem'
import {
  type PoolTransactionFilter,
  PoolTransactionsCard,
} from '~evm/[chainId]/pool/_ui/pool-transactions-card'
import {
  TX_AMOUNT_IN_V2_COLUMN,
  TX_AMOUNT_OUT_V2_COLUMN,
  TX_AMOUNT_USD_V2_COLUMN,
  TX_CREATED_TIME_V2_COLUMN,
  TX_SENDER_V2_COLUMN,
} from './columns'

export enum TransactionType {
  Mint = 'Mint',
  Burn = 'Burn',
  Swap = 'Swap',
}

interface UseTransactionsV2Opts {
  type?: TransactionType | 'All'
  refetchInterval?: number
  first: number
  skip?: number
}

const fetchMints = async (
  address: EvmAddress<'n'>,
  chainId: SushiSwapV2ChainId,
) => {
  const mints = await getSushiV2Mints({
    chainId,
    address,
  })

  return mints.map((mint) => ({
    ...mint.transaction,
    mints: [mint],
    burns: [],
    swaps: [],
  }))
}

const fetchBurns = async (
  address: EvmAddress<'n'>,
  chainId: SushiSwapV2ChainId,
) => {
  const burns = await getSushiV2Burns({
    chainId,
    address,
  })

  return burns.map((burn) => ({
    ...burn.transaction,
    mints: [],
    burns: [burn],
    swaps: [],
  }))
}

const fetchSwaps = async (
  address: EvmAddress<'n'>,
  chainId: SushiSwapV2ChainId,
) => {
  const swaps = await getSushiV2Swaps({
    chainId,
    address,
  })

  return swaps.map((swap) => ({
    ...swap.transaction,
    mints: [],
    burns: [],
    swaps: [swap],
  }))
}

// Will only support the last 1k txs
// The fact that there are different subtransactions aggregated under one transaction makes paging a bit difficult
function useTransactionsV2(
  pool: RawV2Pool | V2Pool | undefined | null,
  poolAddress: EvmAddress<'n'>,
  opts: UseTransactionsV2Opts,
) {
  return useQuery({
    queryKey: ['poolTransactionsV2', poolAddress, pool?.chainId, opts],
    queryFn: async () => {
      if (!pool || !isSushiSwapV2ChainId(pool.chainId)) return []

      let transactions

      switch (opts.type) {
        case TransactionType.Burn:
          transactions = await fetchBurns(poolAddress, pool.chainId)
          break
        case TransactionType.Mint:
          transactions = await fetchMints(poolAddress, pool.chainId)
          break
        case TransactionType.Swap:
          transactions = await fetchSwaps(poolAddress, pool.chainId)
          break
        default:
          transactions = await fetchSwaps(poolAddress, pool.chainId)
      }

      if (!transactions.length) return []

      return transactions.flatMap((transaction) => {
        const mints = (
          transaction.mints as NonNullable<(typeof transaction.mints)[0]>[]
        ).map((mint) => ({
          ...mint,
          sender: String(mint.sender),
          amount0: Number(mint.amount0),
          amount1: Number(mint.amount1),
          type: TransactionType.Mint as const,
        }))

        const burns = (
          transaction.burns as NonNullable<(typeof transaction.burns)[0]>[]
        ).map((burn) => ({
          ...burn,
          sender: String(burn.sender),
          amount0: Number(burn.amount0),
          amount1: Number(burn.amount1),
          type: TransactionType.Burn as const,
        }))

        const swaps = (
          transaction.swaps as NonNullable<(typeof transaction.swaps)[0]>[]
        ).map((swap) => ({
          ...swap,
          sender: String(swap.sender),
          to: String(swap.to),
          amountIn: Number(
            swap.amount0In !== '0' ? swap.amount0In : swap.amount1In,
          ),
          amountOut: Number(
            swap.amount0Out !== '0' ? swap.amount0Out : swap.amount1Out,
          ),
          type: TransactionType.Swap as const,
        }))

        return [...mints, ...burns, ...swaps]
          .flatMap((subtransaction) => ({
            symbol0: pool.token0.symbol,
            symbol1: pool.token1.symbol,
            chainId: pool.chainId,
            txHash: transaction.id,
            createdAtTimestamp: Number(transaction.createdAtTimestamp),
            createdAtBlock: Number(transaction.createdAtBlock),
            ...subtransaction,
            amountUSD: Number(subtransaction.amountUSD),
            logIndex: Number(subtransaction.logIndex),
          }))
          .sort((a, b) => b.logIndex - a.logIndex)
      })
    },
    enabled: Boolean(pool && isSushiSwapV2ChainId(pool?.chainId)),
    refetchInterval: opts?.refetchInterval,
  })
}

type Transaction = NonNullable<ReturnType<typeof useTransactionsV2>['data']>[0]

function getTransactionUrl(row: Transaction): string {
  return getEvmChainById(row.chainId).getTransactionUrl(row.txHash as Hex) ?? ''
}

interface PoolTransactionsV2Props {
  pool: RawV2Pool
  poolAddress: EvmAddress<'n'>
}

const PoolTransactionsV2: FC<PoolTransactionsV2Props> = ({
  pool,
  poolAddress,
}) => {
  const [filter, setFilter] = useState<PoolTransactionFilter>('Swap')
  const type = TransactionType[filter]

  const columns = useMemo(() => {
    return [
      TX_SENDER_V2_COLUMN,
      TX_AMOUNT_IN_V2_COLUMN(type),
      TX_AMOUNT_OUT_V2_COLUMN(type),
      TX_AMOUNT_USD_V2_COLUMN,
      TX_CREATED_TIME_V2_COLUMN,
    ]
  }, [type])

  const { data, isLoading } = useTransactionsV2(pool, poolAddress, {
    type,
    first: 100,
    refetchInterval: 60_000,
  })

  return (
    <PoolTransactionsCard
      columns={columns}
      transactions={data}
      isLoading={isLoading}
      filter={filter}
      onFilterChange={setFilter}
      getTransactionUrl={getTransactionUrl}
    />
  )
}

export type { Transaction }
export { PoolTransactionsV2, useTransactionsV2 }
