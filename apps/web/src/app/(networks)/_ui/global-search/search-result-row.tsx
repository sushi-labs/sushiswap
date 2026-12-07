import type {
  GlobalSearchPool,
  GlobalSearchToken,
} from '@sushiswap/graph-client/data-api'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  getTokenFallbackIconStyle,
  getTokenFallbackMonogram,
  LinkInternal,
} from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import type { ReactElement, ReactNode } from 'react'
import { PROTOCOL_MAP } from 'src/lib/constants'
import { getNetworkName } from 'src/lib/network'
import { type ChainId, shortenAddress } from 'sushi'

interface RowLinkProps {
  id: string
  href: string
  highlighted: boolean
  onNavigate: () => void
}

export function SearchTokenRow({
  token,
  ...link
}: RowLinkProps & { token: GlobalSearchToken }): ReactElement {
  return (
    <ResultRow
      {...link}
      name={token.name || token.symbol}
      subtitle={`${token.symbol} · ${getNetworkName(token.chainId)}`}
      address={token.address}
      icons={<AssetIcon asset={token} size={46} logoUrl={token.logoUrl} />}
      chainId={token.chainId}
    />
  )
}

export function SearchPoolRow({
  pool,
  ...link
}: RowLinkProps & { pool: GlobalSearchPool }): ReactElement {
  return (
    <ResultRow
      {...link}
      name={pool.name || `${pool.token0.symbol}/${pool.token1.symbol}`}
      subtitle={`${PROTOCOL_MAP[pool.protocol]} · ${getNetworkName(pool.chainId)}`}
      address={pool.identifier}
      icons={
        <span className="flex items-center -space-x-3">
          <AssetIcon asset={pool.token0} size={30} />
          <AssetIcon asset={pool.token1} size={30} />
        </span>
      }
      chainId={pool.chainId}
    />
  )
}

export function SearchResultRowLayout({
  icons,
  details,
  address,
}: {
  icons: ReactNode
  details: ReactNode
  address: ReactNode
}): ReactElement {
  return (
    <div className="flex min-h-[66px] items-center gap-3 px-2 py-2 sm:gap-4">
      <div
        className="relative flex h-[46px] w-12 shrink-0 items-center"
        aria-hidden="true"
      >
        {icons}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">{details}</div>
      <div className="shrink-0 text-xs tabular-nums text-muted-foreground sm:text-sm">
        {address}
      </div>
    </div>
  )
}

function ResultRow({
  id,
  href,
  highlighted,
  name,
  subtitle,
  address,
  chainId,
  icons,
  onNavigate,
}: RowLinkProps & {
  name: string
  subtitle: string
  address: string
  chainId: ChainId
  icons: ReactNode
}): ReactElement {
  return (
    <div role="row" aria-selected={highlighted} tabIndex={-1}>
      <div role="gridcell" tabIndex={-1}>
        <LinkInternal
          id={id}
          data-search-result=""
          data-highlighted={highlighted || undefined}
          href={href}
          prefetch={false}
          onNavigate={onNavigate}
          className="-mx-2 block rounded-lg outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pink data-[highlighted=true]:bg-muted data-[highlighted=true]:ring-2 data-[highlighted=true]:ring-inset data-[highlighted=true]:ring-pink"
        >
          <SearchResultRowLayout
            icons={
              <>
                {icons}
                <NetworkIcon
                  chainId={chainId}
                  width={18}
                  height={18}
                  className="absolute -bottom-0.5 -right-0.5 rounded-full ring-2 ring-background"
                />
              </>
            }
            details={
              <>
                <span className="truncate font-medium text-primary">
                  {name}
                </span>
                <span className="truncate text-sm text-muted-foreground">
                  {subtitle}
                </span>
              </>
            }
            address={<span title={address}>{shortenAddress(address, 3)}</span>}
          />
        </LinkInternal>
      </div>
    </div>
  )
}

function AssetIcon({
  asset,
  size,
  logoUrl,
}: {
  asset: Pick<GlobalSearchPool['token0'], 'chainId' | 'address' | 'symbol'>
  size: number
  logoUrl?: string | null
}): ReactElement {
  const src =
    logoUrl && /^https?:\/\//i.test(logoUrl)
      ? logoUrl
      : `tokens/${asset.chainId}/${encodeURIComponent(asset.address)}`

  return (
    <Avatar style={{ width: size, height: size }}>
      <AvatarImage alt="" src={src} width={size} />
      <AvatarFallback style={getTokenFallbackIconStyle(asset, size)}>
        {getTokenFallbackMonogram(asset.symbol)}
      </AvatarFallback>
    </Avatar>
  )
}
