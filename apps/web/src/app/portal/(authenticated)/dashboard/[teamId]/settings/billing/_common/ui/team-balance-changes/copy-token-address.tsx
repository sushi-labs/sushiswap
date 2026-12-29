'use client'

import { ClipboardDocumentIcon } from '@heroicons/react/24/solid'
import { ClipboardController } from '@sushiswap/ui'
import type { EvmAddress } from 'sushi/evm'

export function CopyTokenAddress({ address }: { address: EvmAddress }) {
  return (
    <ClipboardController>
      {({ setCopied }) => (
        <ClipboardDocumentIcon
          width={20}
          height={20}
          className="ml-1 cursor-pointer"
          onClick={() => setCopied(address)}
        />
      )}
    </ClipboardController>
  )
}
