'use client'

import {
  ArrowTopRightOnSquareIcon,
  CheckIcon,
  DocumentDuplicateIcon,
} from '@heroicons/react/20/solid'
import { ClipboardController } from '@sushiswap/ui'
import { shortenAddress } from 'sushi'
import { type EvmAddress, type EvmChainId, getEvmChainById } from 'sushi/evm'

export function AddressLink({
  chainId,
  address,
  kind = 'account',
  copyable = false,
}: {
  chainId: EvmChainId
  address: EvmAddress
  kind?: 'account' | 'contract' | 'token'
  copyable?: boolean
}) {
  const chain = getEvmChainById(chainId)
  const link = (
    <a
      href={
        kind === 'token'
          ? chain.getTokenUrl(address)
          : chain.getAccountUrl(address)
      }
      target="_blank"
      rel="noopener noreferrer"
      title={
        kind === 'contract'
          ? `View ${address} on the ${chain.name} explorer`
          : address
      }
      className="font-mono text-xs text-muted-foreground transition-colors hover:text-primary"
    >
      {kind !== 'account' ? (
        <span className="inline-flex items-center gap-1">
          {shortenAddress(address)}
          <ArrowTopRightOnSquareIcon aria-hidden="true" className="size-3" />
        </span>
      ) : (
        shortenAddress(address)
      )}
    </a>
  )

  if (!copyable) return link

  return (
    <span className="inline-flex items-center gap-1">
      {link}
      <ClipboardController hideTooltip>
        {({ isCopied, setCopied }) => (
          <button
            type="button"
            onClick={() => setCopied(address)}
            aria-label={isCopied ? 'Address copied' : 'Copy address'}
            title={isCopied ? 'Address copied' : 'Copy address'}
            className="text-muted-foreground transition-colors hover:text-primary"
          >
            {isCopied ? (
              <CheckIcon aria-hidden="true" className="size-3.5 text-green" />
            ) : (
              <DocumentDuplicateIcon aria-hidden="true" className="size-3.5" />
            )}
          </button>
        )}
      </ClipboardController>
    </span>
  )
}
