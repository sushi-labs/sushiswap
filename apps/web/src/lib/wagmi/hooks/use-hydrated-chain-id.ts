'use client'

import { getChainId, watchChainId } from '@wagmi/core'
import { useCallback, useSyncExternalStore } from 'react'
import type { EvmChainId } from 'sushi/evm'
import { useConfig } from 'wagmi'

export function useHydratedChainId(): EvmChainId {
  const config = useConfig()
  const subscribe = useCallback(
    (onChange: () => void) => watchChainId(config, { onChange }),
    [config],
  )

  // Wagmi can restore the saved chain before a streamed component hydrates.
  // Use the same default chain as the server until that component hydrates.
  return useSyncExternalStore(
    subscribe,
    () => getChainId(config),
    () => config.chains[0].id,
  )
}
