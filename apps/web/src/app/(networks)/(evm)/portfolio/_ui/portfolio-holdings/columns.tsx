import type { ColumnDef } from '@tanstack/react-table'
import {
  PortfolioTokenActions,
  PortfolioTokenAmount,
  PortfolioTokenChange,
  PortfolioTokenLabel,
  PortfolioTokenValue,
} from './token-cells'
import type { PortfolioHolding, PortfolioHoldingCurrency } from './types'

const NUMBER_META = {
  header: { className: 'text-right' },
  body: { className: '!px-2 text-right tabular-nums' },
}

export function getHoldingsColumns(
  onSend: (currency: PortfolioHoldingCurrency) => void,
): ColumnDef<PortfolioHolding, unknown>[] {
  return [
    {
      id: 'token',
      header: 'Token',
      meta: { body: { className: '!static !pl-0 !pr-2' } },
      cell: ({ row }) => <PortfolioTokenLabel holding={row.original} />,
    },
    {
      id: 'price',
      header: 'Price',
      meta: NUMBER_META,
      cell: ({ row }) => (
        <PortfolioTokenValue value={row.original.token.price} kind="price" />
      ),
    },
    {
      id: 'change',
      header: '24h',
      meta: NUMBER_META,
      cell: ({ row }) => (
        <PortfolioTokenChange change={row.original.token.price24hChange} />
      ),
    },
    {
      id: 'holdings',
      header: 'Holdings',
      meta: NUMBER_META,
      cell: ({ row }) => <PortfolioTokenAmount token={row.original.token} />,
    },
    {
      id: 'value',
      header: 'Value',
      meta: NUMBER_META,
      cell: ({ row }) => (
        <PortfolioTokenValue value={row.original.token.amountUSD} />
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      meta: { body: { className: '!px-0 text-right' } },
      cell: ({ row }) => (
        <PortfolioTokenActions holding={row.original} onSend={onSend} />
      ),
    },
  ]
}
