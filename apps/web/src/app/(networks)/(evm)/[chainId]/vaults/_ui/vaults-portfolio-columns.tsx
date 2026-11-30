import { EllipsisHorizontalIcon } from '@heroicons/react/20/solid'
import {
  Chip,
  Currency,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  IconButton,
  SkeletonCircle,
  SkeletonText,
} from '@sushiswap/ui'
import type { ColumnDef } from '@tanstack/react-table'
import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  STEER_APR_COLUMN,
  STEER_POSITION_SIZE_COLUMN,
} from 'src/lib/steer/components/steer-smart-positions-table/columns'
import type { SteerAccountPositionExtended } from 'src/lib/steer/hooks'
import { formatPercent, formatUSD } from 'sushi'
import { unwrapEvmToken } from 'sushi/evm'
import { getVaultHref, getVaultStrategyName } from '../_lib/vaults'

interface VaultPositionProps {
  position: SteerAccountPositionExtended
}

export function VaultPositionPool({ position }: VaultPositionProps): ReactNode {
  const { token0, token1, vault } = position

  return (
    <div className="flex min-w-0 items-center gap-3">
      <Currency.IconList iconWidth={32} iconHeight={32}>
        <Currency.Icon disableLink currency={token0} />
        <Currency.Icon disableLink currency={token1} />
      </Currency.IconList>
      <div className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-sm font-medium">
          {unwrapEvmToken(token0).symbol} / {unwrapEvmToken(token1).symbol}
        </span>
        <div className="flex flex-wrap gap-1">
          <Chip variant="muted">V3</Chip>
          <Chip variant="muted" title="Swap fee">
            {formatPercent(vault.swapFee)}
          </Chip>
          {vault.isIncentivized && <Chip variant="green">Rewards</Chip>}
          {vault.isDeprecated && <Chip variant="red">Deprecated</Chip>}
        </div>
      </div>
    </div>
  )
}

export function VaultPositionActions({
  position,
}: VaultPositionProps): ReactNode {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          icon={EllipsisHorizontalIcon}
          name="Vault position actions"
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          {getVaultStrategyName(position.vault)}
        </DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link href={getVaultHref(position.vault)}>View details</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Unavailable(): ReactNode {
  return (
    <span className="text-muted-foreground">
      <span aria-hidden="true">—</span>
      <span className="sr-only">Unavailable</span>
    </span>
  )
}

export const VAULT_POSITION_METRIC_COLUMNS = [
  {
    id: 'tvl',
    header: 'TVL',
    accessorFn: (position) => position.vault.vaultLiquidityUSD,
    cell: ({ row }) => formatUSD(row.original.vault.vaultLiquidityUSD),
    meta: { body: { skeleton: <SkeletonText fontSize="lg" /> } },
    size: 140,
  },
  {
    ...STEER_POSITION_SIZE_COLUMN,
    header: 'Position Value',
    size: 150,
  },
  {
    ...STEER_APR_COLUMN,
    header: 'Est. APR',
    size: 140,
    meta: { ...STEER_APR_COLUMN.meta, disableLink: true },
  },
] satisfies ColumnDef<SteerAccountPositionExtended, unknown>[]

export const VAULT_POSITION_COLUMNS = [
  {
    id: 'pool',
    header: 'Pool',
    cell: ({ row }) => <VaultPositionPool position={row.original} />,
    meta: {
      body: {
        className: '!pl-6',
        skeleton: (
          <div className="flex items-center gap-3">
            <SkeletonCircle radius={32} />
            <SkeletonText fontSize="lg" />
          </div>
        ),
      },
    },
    size: 300,
  },
  ...VAULT_POSITION_METRIC_COLUMNS,
  {
    id: 'yieldEarned',
    header: 'Yield Earned',
    cell: () => <Unavailable />,
    meta: { disableLink: true },
    size: 170,
  },
  {
    id: 'percentageChange',
    header: 'Percentage Change',
    cell: () => <Unavailable />,
    meta: { disableLink: true },
    size: 180,
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <VaultPositionActions position={row.original} />,
    meta: { disableLink: true },
    size: 64,
  },
] satisfies ColumnDef<SteerAccountPositionExtended, unknown>[]
