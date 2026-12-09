import {
  ArrowDownRightIcon,
  EllipsisHorizontalIcon,
  GiftIcon,
  LightBulbIcon,
  MinusIcon,
  PlusIcon,
  RectangleStackIcon,
} from '@heroicons/react/24/outline'
import type { Pool } from '@sushiswap/graph-client/data-api'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@sushiswap/ui'
import Link from 'next/link'
import type { JSX, ReactNode } from 'react'
import { getPoolHref } from 'src/lib/pool/pool-href'
import {
  EvmNative,
  getEvmChainById,
  isMerklChainId,
  SushiSwapProtocol,
} from 'sushi/evm'
import { ProtocolBadge } from './protocol-badge'

export function PoolActions({ pool }: { pool: Pool }): JSX.Element {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button icon={EllipsisHorizontalIcon} variant="ghost" size="sm">
          <span className="sr-only">Open menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-fit">
        <DropdownMenuLabel className="flex items-center gap-2">
          {pool.name}
          <ProtocolBadge protocol={pool.protocol} />
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <PoolActionGroups pool={pool} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function PoolActionGroups({ pool }: { pool: Pool }): JSX.Element {
  const href = getPoolHref(pool)

  switch (pool.protocol) {
    case SushiSwapProtocol.SUSHISWAP_V2:
      return <V2PoolActions href={href} />
    case SushiSwapProtocol.SUSHISWAP_V3:
      return <V3PoolActions pool={pool} href={href} />
    case SushiSwapProtocol.SUSHISWAP_V4:
      return <ConcentratedPoolActions href={href} />
  }
}

function V2PoolActions({ href }: { href: string }): JSX.Element {
  return (
    <DropdownMenuGroup>
      <PoolActionItem href={`${href}/add`} icon={<PlusIcon />}>
        Add liquidity
      </PoolActionItem>
      <PoolActionItem href={`${href}/remove`} icon={<MinusIcon />}>
        Remove liquidity
      </PoolActionItem>
    </DropdownMenuGroup>
  )
}

function ConcentratedPoolActions({
  href,
  children,
}: {
  href: string
  children?: ReactNode
}): JSX.Element {
  return (
    <DropdownMenuGroup>
      <PoolActionItem href={href} icon={<ArrowDownRightIcon />}>
        Pool details
      </PoolActionItem>
      <PoolActionItem href={`${href}/create`} icon={<PlusIcon />}>
        Create position
      </PoolActionItem>
      <PoolActionItem href={`${href}/positions`} icon={<RectangleStackIcon />}>
        Manage positions
      </PoolActionItem>
      {children}
    </DropdownMenuGroup>
  )
}

function V3PoolActions({
  pool,
  href,
}: {
  pool: Pool
  href: string
}): JSX.Element {
  return (
    <>
      <ConcentratedPoolActions href={href}>
        <PoolActionItem
          href={pool.isSmartPool ? `${href}/smart` : undefined}
          icon={
            <>
              <LightBulbIcon />
              <sup className="absolute -right-1 -top-0.5 rounded-full bg-background">
                <PlusIcon className="size-3" />
              </sup>
            </>
          }
          tooltip={
            pool.isSmartPool
              ? 'Liquidity Vaults optimize liquidity allocation within custom price ranges, enhancing trading efficiency by providing deeper liquidity around the current price, increasing Liquidity Providers (LP) fee earnings.'
              : 'No Liquidity Vaults available for this pool'
          }
        >
          Create smart position
        </PoolActionItem>
      </ConcentratedPoolActions>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <IncentivizeV3PoolAction pool={pool} />
      </DropdownMenuGroup>
    </>
  )
}

function IncentivizeV3PoolAction({
  pool: { chainId, token0Address, token1Address, swapFee },
}: {
  pool: Pool
}): JSX.Element {
  let href: string | undefined
  if (isMerklChainId(chainId)) {
    const wrappedNative = EvmNative.fromChainId(chainId).wrap().address
    const search = new URLSearchParams({
      fromCurrency: token0Address === wrappedNative ? 'NATIVE' : token0Address,
      toCurrency: token1Address === wrappedNative ? 'NATIVE' : token1Address,
      feeAmount: String(swapFee * 10_000 * 100),
    })
    href = `/${getEvmChainById(chainId).key}/pool/incentivize?${search}`
  }

  return (
    <PoolActionItem
      href={href}
      icon={<GiftIcon />}
      tooltip={
        href
          ? 'Add rewards to a pool to incentivize liquidity providers joining in.'
          : 'Not available on this network'
      }
    >
      Add incentive
    </PoolActionItem>
  )
}

function PoolActionItem({
  children,
  href,
  icon,
  tooltip,
}: {
  children: ReactNode
  href?: string
  icon: ReactNode
  tooltip?: string
}): JSX.Element {
  const label = (
    <>
      <span aria-hidden className="relative mr-2 [&>svg]:size-4">
        {icon}
      </span>
      {children}
    </>
  )

  const item = href ? (
    <DropdownMenuItem asChild>
      <Link href={href} shallow onClick={(event) => event.stopPropagation()}>
        {label}
      </Link>
    </DropdownMenuItem>
  ) : (
    <DropdownMenuItem disabled>{label}</DropdownMenuItem>
  )

  if (!tooltip) return item

  return (
    <TooltipProvider>
      <Tooltip delayDuration={0}>
        <TooltipTrigger asChild>
          {href ? item : <div>{item}</div>}
        </TooltipTrigger>
        <TooltipContent side="left" className="max-w-[240px]">
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
