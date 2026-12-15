'use client'

import { StrKey } from '@stellar/stellar-sdk'
import { skipToken, useQuery } from '@tanstack/react-query'
import {
  isStellarContractAddress,
  STELLAR_USDT0,
  STELLAR_XLM,
  StellarChainId,
  type StellarToken,
} from 'sushi/stellar'
import { getTokenByContract } from '../../soroban/token-helpers'

export function useStellarSwapToken(
  address: string | undefined,
  fallback?: StellarToken,
): StellarToken | undefined {
  const contract =
    address &&
    isStellarContractAddress(address) &&
    StrKey.isValidContract(address)
      ? address
      : undefined
  const query = useQuery({
    queryKey: ['stellar', 'token', contract],
    queryFn: contract
      ? () => getTokenByContract(contract, { strict: true })
      : skipToken,
    initialData: [
      STELLAR_XLM[StellarChainId.STELLAR],
      STELLAR_USDT0[StellarChainId.STELLAR],
    ].find((token) => token.address === contract),
    staleTime: 900000,
    refetchOnWindowFocus: false,
    retry: false,
  })

  if (!contract) return fallback
  return query.data ?? (query.isError ? fallback : undefined)
}
