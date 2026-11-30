'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import {
  type EvmChainId,
  multicall3Abi_getCurrentBlockTimestamp,
} from 'sushi/evm'
import { useBlockNumber, useReadContract } from 'wagmi'
import { isPublicEvmChainId } from '../../config/viem'
import {
  MULTICALL_3_ADDRESS,
  type Multicall3ChainId,
} from '../contracts/multicall3'

// TODO: Readd direct export, not sure why it's not working
export function getCurrentBlockTimestampReadConfig(chainId: Multicall3ChainId) {
  return {
    chainId,
    address: MULTICALL_3_ADDRESS[chainId],
  } as const
}

export const useCurrentBlockTimestamp = (
  chainId: EvmChainId,
  enabled = true,
) => {
  const queryClient = useQueryClient()
  const config = isPublicEvmChainId(chainId)
    ? getCurrentBlockTimestampReadConfig(chainId)
    : undefined
  const query = useReadContract({
    ...config,
    abi: multicall3Abi_getCurrentBlockTimestamp,
    functionName: 'getCurrentBlockTimestamp',
    query: {
      enabled: enabled && !!config,
    },
  })

  const { data: blockNumber } = useBlockNumber({
    chainId: config?.chainId,
    watch: !!config,
    query: { enabled: !!config },
  })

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
