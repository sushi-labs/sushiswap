'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Amount } from 'sushi'
import type { EvmAddress, EvmChainId, EvmToken } from 'sushi/evm'
import { erc20Abi } from 'viem'
import { useBlockNumber, useReadContract } from 'wagmi'

interface UseTokenAllowance {
  token?: EvmToken
  chainId: EvmChainId | undefined
  owner: EvmAddress | undefined
  spender: EvmAddress | undefined
  enabled?: boolean
}

export const useTokenAllowance = ({
  chainId,
  token,
  owner,
  spender,
  enabled = true,
}: UseTokenAllowance) => {
  const queryClient = useQueryClient()
  const query = useReadContract({
    chainId,
    address: token ? token.address : undefined,
    abi: erc20Abi,
    functionName: 'allowance',
    args: [owner as EvmAddress, spender as EvmAddress],
    query: {
      enabled: Boolean(token && owner && spender && enabled && chainId),
      select: (data) => {
        if (token) {
          return new Amount(token, data.toString())
        }
      },
    },
  })

  const { data: blockNumber } = useBlockNumber({ chainId, watch: true })

  useEffect(() => {
    if (blockNumber) {
      queryClient.invalidateQueries(
        { queryKey: query.queryKey },
        { cancelRefetch: false },
      )
    }
  }, [blockNumber, queryClient, query.queryKey])

  return query
}
