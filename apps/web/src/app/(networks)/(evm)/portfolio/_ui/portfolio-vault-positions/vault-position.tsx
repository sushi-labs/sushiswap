import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { useFiatCurrency } from 'src/lib/fiat-currency/fiat-currency-context'
import { getNetworkName } from 'src/lib/network'
import type { RobinhoodStockToken } from 'src/lib/robinhood/stock-tokens'
import type { useMultiChainSteerVaultPositions } from 'src/lib/steer/hooks/use-multi-chain-steer-vault-positions'
import {
  getVaultHref,
  getVaultIdentity,
} from '~evm/[chainId]/vaults/_lib/vaults'
import { VaultIdentityIcon } from '~evm/[chainId]/vaults/_ui/vault-identity-icon'
import { VaultPositionActions } from '~evm/[chainId]/vaults/_ui/vaults-portfolio-columns'

export function VaultPosition({
  position,
  stockTokens,
}: {
  position: ReturnType<
    typeof useMultiChainSteerVaultPositions
  >['positions'][number]
  stockTokens?: readonly RobinhoodStockToken[]
}): ReactElement {
  const identity = getVaultIdentity(position.vault, stockTokens)
  const { formatFiat } = useFiatCurrency()

  return (
    <li className="flex items-center gap-2 py-2.5">
      <Link
        href={getVaultHref(position.vault)}
        className="group flex min-w-0 flex-1 items-center justify-between gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center">
            <VaultIdentityIcon identity={identity} iconSize={24} />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-medium group-hover:underline">
              {identity.title}
            </div>
            <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <span className="truncate">{identity.subtitle}</span>
              <span className="flex shrink-0 items-center gap-1">
                <NetworkIcon
                  chainId={position.vault.chainId}
                  width={12}
                  height={12}
                  aria-hidden="true"
                />
                {getNetworkName(position.vault.chainId)}
              </span>
            </div>
          </div>
        </div>
        <span className="shrink-0 text-right text-sm font-semibold tabular-nums">
          {formatFiat(
            position.hasCompleteValue ? position.totalAmountUSD : null,
          )}
        </span>
      </Link>
      <VaultPositionActions position={position} />
    </li>
  )
}
