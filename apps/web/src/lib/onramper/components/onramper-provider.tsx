'use client'

import {
  type CreateOnramperUrlInput,
  OnramperProvider as OnramperProviderInternal,
} from '@sushiswap/ui'
import { type FC, type ReactNode, useCallback } from 'react'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import type { EvmAddress } from 'sushi/evm'
import type { Hex } from 'viem'
import { useSignMessage } from 'wagmi'
import { z } from 'zod'

async function postOnramper(
  body: { address: EvmAddress } | { signature: Hex },
  signal?: AbortSignal,
): Promise<unknown> {
  const response = await fetch('/api/onramper', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    redirect: 'error',
    signal,
  })
  if (!response.ok) throw new Error('Onramper verification failed')
  return response.json()
}

export const OnramperProvider: FC<{
  children: ReactNode
}> = ({ children }) => {
  const { address } = useConnection()
  const { mutateAsync: signMessage } = useSignMessage()
  const createUrl = useCallback(
    async ({ signal }: CreateOnramperUrlInput) => {
      if (!address) throw new Error('Connect a wallet to use Onramper')
      const { message } = z
        .object({ message: z.string().min(1) })
        .parse(await postOnramper({ address }, signal))
      signal?.throwIfAborted()
      const signature = await signMessage({ account: address, message })
      signal?.throwIfAborted()
      const { url } = z
        .object({
          url: z.url({
            protocol: /^https$/,
            hostname: /^buy\.onramper\.(com|dev)$/,
          }),
        })
        .parse(await postOnramper({ signature }, signal))
      return url
    },
    [address, signMessage],
  )

  return (
    <OnramperProviderInternal
      createOnramperUrl={createUrl}
      requireWalletVerification
      address={address}
    >
      {children}
    </OnramperProviderInternal>
  )
}
