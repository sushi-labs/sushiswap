import type { TerminalHook } from '@sushiswap/graph-client/data-api'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import type { EvmAddress } from 'sushi/evm'
import { followTerminalStream } from '../../../_lib/stream'
import { terminalStreams } from '../../../_lib/stream-sources'
import { usePoolDetails } from '../pool-data-provider'

export function usePoolHook(address: EvmAddress) {
  const {
    chainId,
    definition: { key: pool },
  } = usePoolDetails()
  const client = useQueryClient()
  const { data, isError, refetch } = useQuery({
    queryKey: ['terminal', 'hook', pool, address],
    queryFn: () => terminalStreams.hook.read({ chainId, pool, address }),
  })

  // Reviews, contract observations and clock-only charges can change without
  // a stream event. Recheck sooner while the first observation is pending.
  const pending = data?.info?.contract.freshness !== 'CURRENT'
  useEffect(() => {
    const timer = setInterval(
      () => {
        if (!document.hidden) void refetch()
      },
      pending ? 10_000 : 60_000,
    )
    return () => clearInterval(timer)
  }, [pending, refetch])

  const streaming = Boolean(data?.streamCursor)
  useEffect(() => {
    if (!streaming) return
    const key = ['terminal', 'hook', pool, address]
    return followTerminalStream({
      kind: 'hook',
      input: { chainId, pool, address },
      initial: client.getQueryData<TerminalHook>(key) ?? null,
      replace: (snapshot) => client.setQueryData(key, snapshot),
      update: (effects) =>
        client.setQueryData<TerminalHook | null>(
          key,
          (previous) => previous && { ...previous, ...effects },
        ),
      onReset: () =>
        client.setQueryData<TerminalHook | null>(
          key,
          (previous) =>
            previous && { ...previous, charge: null, swapFee: null },
        ),
    })
  }, [streaming, chainId, pool, address, client])

  return { data, isError, refetch }
}
