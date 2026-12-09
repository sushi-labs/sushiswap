'use client'

import { useQuery } from '@tanstack/react-query'
import {
  SUSHISWAP_V4_CL_POOL_MANAGER,
  type SushiSwapV4ChainId,
} from 'sushi/evm'
import { getAddress, isAddress, zeroAddress } from 'viem'
import { usePublicClient } from 'wagmi'
import { readV4HookRegistration, type V4HookRegistration } from './v4-hook'

export type V4HookValidation =
  | {
      status:
        | 'none'
        | 'invalid-address'
        | 'checking'
        | 'no-code'
        | 'invalid-registration'
        | 'unavailable'
    }
  | ({ status: 'valid' } & V4HookRegistration)

interface UseV4HookValidationResult {
  validation: V4HookValidation
  retry(): void
}

export function useV4HookValidation(
  chainId: SushiSwapV4ChainId,
  input: string,
): UseV4HookValidationResult {
  const client = usePublicClient({ chainId })
  const trimmed = input.trim()
  const address =
    trimmed && isAddress(trimmed) ? getAddress(trimmed) : undefined
  const canRead = Boolean(address && address !== zeroAddress && client)
  const query = useQuery({
    queryKey: ['v4HookRegistration', chainId, address],
    queryFn: () => {
      if (!address || !client) throw new Error('Hook RPC is unavailable')
      return readV4HookRegistration(
        client,
        address,
        SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
      )
    },
    enabled: canRead,
    staleTime: 60_000,
    retry: 1,
  })

  let validation: V4HookValidation
  if (!trimmed) validation = { status: 'none' }
  else if (!address || address === zeroAddress)
    validation = { status: 'invalid-address' }
  else if (!client || query.isError || query.fetchStatus === 'paused')
    validation = { status: 'unavailable' }
  else validation = query.data ?? { status: 'checking' }

  return {
    validation,
    retry() {
      if (canRead) void query.refetch()
    },
  }
}
