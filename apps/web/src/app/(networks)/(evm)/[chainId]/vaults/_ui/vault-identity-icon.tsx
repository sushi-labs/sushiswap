import { Currency } from '@sushiswap/ui'
import { NetworkIcon } from '@sushiswap/ui/icons/network-icon'
import type { ReactElement } from 'react'
import { EvmChainId } from 'sushi/evm'
import type { VaultIdentity } from '../_lib/vaults'

export function VaultIdentityIcon({
  identity,
  iconSize = 28,
}: {
  identity: VaultIdentity
  iconSize?: number
}): ReactElement {
  return identity.isStock ? (
    <NetworkIcon
      aria-hidden="true"
      type="naked"
      chainId={EvmChainId.ROBINHOOD}
      className="size-full rounded-xl"
    />
  ) : (
    <Currency.IconList iconWidth={iconSize} iconHeight={iconSize}>
      <Currency.Icon currency={identity.currencies[0]} disableLink />
      <Currency.Icon currency={identity.currencies[1]} disableLink />
    </Currency.IconList>
  )
}
