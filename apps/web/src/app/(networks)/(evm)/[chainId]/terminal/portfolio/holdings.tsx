'use client'
import type {
  PortfolioWalletToken,
  TerminalChainId,
} from '@sushiswap/graph-client/data-api'
import {
  Card,
  ResponsiveDataTable,
  SkeletonBox,
  SkeletonCircle,
  SkeletonText,
} from '@sushiswap/ui'
import type { ColumnDef } from '@tanstack/react-table'
import { useMemo } from 'react'
import { evmCurrencyFromToken } from 'src/lib/currency-from-chain-id'
import { type EvmAddress, isEvmAddress } from 'sushi/evm'
import {
  formatPercentChange,
  formatRawAmount,
  formatSignedUsd,
  formatUsd,
} from '../_lib/format'
import { useTerminalWallet } from '../_lib/terminal-wallet-provider'
import { useTerminalPortfolio } from '../_lib/use-terminal-portfolio'
import { endAligned } from '../_ui/column-meta'
import { MobileRowsSkeleton } from '../_ui/mobile-rows-skeleton'
import { Signed } from '../_ui/signed'
import { Stat } from '../_ui/stat'
import { TableCard } from '../_ui/table-card'
import { TerminalConnectButton } from '../_ui/terminal-connect-button'
import { TokenIdentity } from '../_ui/token-identity'
import { WalletPrompt } from './wallet-prompt'

type Holding = PortfolioWalletToken & { address: EvmAddress }

function holdingColumns(chainId: TerminalChainId): ColumnDef<Holding>[] {
  return [
    {
      id: 'token',
      header: 'Token',
      size: 260,
      cell: ({ row }) => (
        <TokenIdentity currency={evmCurrencyFromToken(chainId, row.original)} />
      ),
      meta: {
        body: {
          skeleton: (
            <div className="flex w-full items-center gap-3">
              <SkeletonCircle radius={32} />
              <div className="flex min-w-0 items-center gap-2">
                <SkeletonBox className="h-3.5 w-[42px] shrink-0" />
                <SkeletonBox className="h-3 w-[86px]" />
              </div>
            </div>
          ),
        },
      },
    },
    {
      id: 'amount',
      header: 'Amount',
      cell: ({ row }) => (
        <span className="tabular-nums">
          {formatRawAmount(row.original.balance, row.original.decimals)}
        </span>
      ),
      meta: endAligned(),
    },
    {
      id: 'value',
      header: 'Value',
      cell: ({ row }) => (
        <span className="tabular-nums">
          {formatUsd(row.original.amountUSD)}
        </span>
      ),
      meta: endAligned(),
    },
    {
      id: 'change',
      header: '24h change',
      cell: ({ row }) => (
        <div className="flex flex-col items-end gap-0.5">
          <Signed value={row.original.amountUSD24Change}>
            {formatSignedUsd(row.original.amountUSD24Change)}
          </Signed>
          <Signed value={row.original.price24hChange} className="text-xs">
            {formatPercentChange(row.original.price24hChange)}
          </Signed>
        </div>
      ),
      meta: {
        ...endAligned(),
        body: {
          className: 'text-right',
          skeleton: (
            <div className="ml-auto flex h-[38px] w-20 flex-col items-end justify-around">
              <SkeletonBox className="h-3 w-16" />
              <SkeletonBox className="h-2.5 w-10" />
            </div>
          ),
        },
      },
    },
  ]
}

export function Holdings({ chainId }: { chainId: TerminalChainId }) {
  const { address } = useTerminalWallet()
  const { data, isPending, isError } = useTerminalPortfolio(chainId, address)

  const columns = useMemo(() => holdingColumns(chainId), [chainId])
  // The wallet query is scoped to this EVM chain; the guard narrows its address type.
  const holdings = useMemo(
    () =>
      data?.tokens.flatMap(({ address, ...token }) =>
        isEvmAddress(address) ? [{ ...token, address }] : [],
      ) ?? [],
    [data],
  )

  if (!address)
    return (
      <WalletPrompt>
        <TerminalConnectButton />
      </WalletPrompt>
    )

  return (
    <section className="flex flex-col gap-4">
      <h1 className="sr-only">Portfolio</h1>
      <Card className="flex flex-col gap-2 p-4">
        <dl className="flex flex-wrap items-end gap-x-10 gap-y-3">
          <Stat label="Total value" size="lg">
            {isPending ? (
              <div className="w-[76px]">
                <SkeletonText fontSize="xl" />
              </div>
            ) : (
              formatUsd(data?.totalUSD)
            )}
          </Stat>
          <Stat label="24h change">
            {isPending ? (
              <div className="w-[130px]">
                <SkeletonText fontSize="sm" />
              </div>
            ) : (
              <Signed value={data?.amountUSD24Change}>
                {formatSignedUsd(data?.amountUSD24Change)}{' '}
                <span className="text-xs">
                  ({formatPercentChange(data?.percentageChange24h)})
                </span>
              </Signed>
            )}
          </Stat>
        </dl>
        {isError && (
          <p role="alert" className="text-sm text-red">
            {data
              ? 'Could not refresh wallet holdings.'
              : 'Wallet holdings unavailable.'}
          </p>
        )}
        {data?.status === 'PARTIAL' && !isError && (
          <p className="text-xs text-muted-foreground">
            Some balances are unavailable.
          </p>
        )}
      </Card>
      <TableCard>
        <ResponsiveDataTable
          breakpoint="md"
          manualSorting
          loading={isPending}
          columns={columns}
          data={holdings}
          desktop={{ estimateSize: 42, skeletonRowCount: 12 }}
          mobile={{
            skeleton: <MobileRowsSkeleton columns={columns} count={8} />,
          }}
        />
      </TableCard>
    </section>
  )
}
