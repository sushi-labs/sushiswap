'use client'
import type {
  TerminalChainId,
  TerminalHolders,
} from '@sushiswap/graph-client/data-api'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import type { EvmAddress } from 'sushi/evm'
import { followTerminalStream } from '../../../_lib/stream'
import { terminalStreams } from '../../../_lib/stream-sources'

export const HOLDERS_PAGE_SIZE = 50

interface HoldersTarget {
  chainId: TerminalChainId
  token: EvmAddress
}

function holdersQueryKey({ chainId, token }: HoldersTarget) {
  return ['terminal', 'holders', chainId, token] as const
}

/** Owns the cached top-holder snapshot and the stream that keeps it current. */
export function useHolders(target: HoldersTarget) {
  const { chainId, token } = target
  const client = useQueryClient()
  const { data, isError, refetch } = useQuery({
    queryKey: holdersQueryKey(target),
    queryFn: () =>
      terminalStreams.holders.read({ ...target, first: HOLDERS_PAGE_SIZE }),
    staleTime: Number.POSITIVE_INFINITY,
  })

  const loaded = data !== undefined
  const [connected, setConnected] = useState<EvmAddress | null>(null)

  useEffect(() => {
    if (!loaded) return
    const key = holdersQueryKey({ chainId, token })
    const initial = client.getQueryData<TerminalHolders>(key) ?? null
    return followTerminalStream({
      kind: 'holders',
      input: { chainId, token, first: HOLDERS_PAGE_SIZE },
      initial,
      replace: (snapshot) => client.setQueryData(key, snapshot),
      status: (live) => setConnected(live ? token : null),
      update: (snapshot) => client.setQueryData(key, snapshot),
    })
  }, [chainId, token, loaded, client])

  const live = connected === token

  return useMemo(
    () => ({ data, isError, refetch, live }),
    [data, isError, refetch, live],
  )
}
