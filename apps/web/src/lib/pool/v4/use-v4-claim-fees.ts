'use client'

import { TTLStorageKey } from '@sushiswap/hooks'
import { createErrorToast, createToast } from '@sushiswap/notifications'
import { useQueryClient } from '@tanstack/react-query'
import { type Config, getConnection } from '@wagmi/core'
import { useRef, useState } from 'react'
import { logger } from 'src/lib/logger'
import { isUserRejectedError } from 'src/lib/wagmi/errors'
import { useTransactionDeadline } from 'src/lib/wagmi/hooks/utils/hooks/use-transaction-deadline'
import { waitForSuccessfulReceipt } from 'src/lib/wagmi/transactions/wait-for-successful-receipt'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import {
  type EvmAddress,
  SUSHISWAP_V4_CL_POOL_MANAGER,
  SUSHISWAP_V4_CL_POSITION_MANAGER,
  type SushiSwapV4ChainId,
} from 'sushi/evm'
import { type Hash, type Hex, isAddressEqual } from 'viem'
import { useConfig, usePublicClient, useSendTransaction } from 'wagmi'
import { useRefetchBalances } from '~evm/_common/ui/balance-provider/use-refetch-balances'
import {
  onV4PositionFeesCollected,
  readV4PositionDetails,
  readV4PositionFees,
  type V4PositionDetails,
} from './use-v4-positions'
import { getV4ClaimFeesCalldata } from './v4-claim-fees-call'

export interface V4ClaimPosition {
  tokenId: bigint
  poolId: Hex
}

interface UseV4ClaimFeesParams {
  chainId: SushiSwapV4ChainId
  positions: readonly V4ClaimPosition[]
  owner?: EvmAddress
  enabled?: boolean
}

type ClaimStatus = 'idle' | 'pending' | 'success' | 'error'

interface ClaimState {
  status: ClaimStatus
  hash?: Hash
  confirmedHash?: Hash
}

interface UseV4ClaimFeesResult extends ClaimState {
  claim(): Promise<Hash | undefined>
  canClaim: boolean
  isPending: boolean
  reset(): void
}

// Retain a pending claim across the two entry points in this browser session.
const pendingClaims = new Set<string>()

async function readClaimablePositions(
  config: Config,
  chainId: SushiSwapV4ChainId,
  positions: readonly V4ClaimPosition[],
  owner: EvmAddress,
): Promise<V4PositionDetails[]> {
  const tokenIds = new Set(positions.map(({ tokenId }) => tokenId))
  if (tokenIds.size !== positions.length) {
    throw new Error('Select distinct positions to claim fees.')
  }

  const checkedPositions = await Promise.all(
    positions.map(async ({ tokenId, poolId }) => {
      const position = await readV4PositionDetails(config, chainId, tokenId)
      if (
        !position ||
        !isAddressEqual(position.owner, owner) ||
        !isAddressEqual(
          position.poolKey.poolManager,
          SUSHISWAP_V4_CL_POOL_MANAGER[chainId],
        ) ||
        position.poolId.toLowerCase() !== poolId.toLowerCase()
      ) {
        throw new Error(
          'A position has changed. Reopen the fee review before claiming.',
        )
      }
      const { amount0, amount1 } = await readV4PositionFees(
        config,
        chainId,
        position,
      )
      return amount0 > 0n || amount1 > 0n ? position : undefined
    }),
  )
  return checkedPositions.filter((position) => position !== undefined)
}

export function useV4ClaimFees({
  chainId,
  positions,
  owner,
  enabled = true,
}: UseV4ClaimFeesParams): UseV4ClaimFeesResult {
  const { address, chainId: walletChainId, connector } = useConnection()
  const config = useConfig()
  const client = usePublicClient({ chainId })
  const queryClient = useQueryClient()
  const { refetchChain } = useRefetchBalances()
  const { mutateAsync: sendTransaction } = useSendTransaction()
  const submitting = useRef(false)
  const [state, setState] = useState<ClaimState>({ status: 'idle' })
  const isPending = state.status === 'pending'
  const ready =
    enabled &&
    positions.length > 0 &&
    walletChainId === chainId &&
    Boolean(
      client &&
        connector &&
        address &&
        (!owner || isAddressEqual(owner, address)),
    )
  const { data: deadline } = useTransactionDeadline({
    chainId,
    enabled: ready,
    storageKey: TTLStorageKey.RemoveLiquidity,
  })
  const canClaim = ready && Boolean(deadline) && !isPending

  function assertCurrentWallet(expected: EvmAddress): void {
    const current = getConnection(config)
    if (
      !current.address ||
      !isAddressEqual(current.address, expected) ||
      current.chainId !== chainId ||
      current.connector?.uid !== connector?.uid
    ) {
      throw new Error(
        'The connected wallet or network changed. Review the claim again.',
      )
    }
  }

  function reset(): void {
    if (!submitting.current) setState({ status: 'idle' })
  }

  async function claim(): Promise<Hash | undefined> {
    if (!canClaim || !client || !address || !deadline || submitting.current) {
      return
    }
    const claimKeys = positions.map(({ tokenId }) => `${chainId}:${tokenId}`)
    if (claimKeys.some((key) => pendingClaims.has(key))) {
      createErrorToast(
        'One of these positions already has a pending claim.',
        true,
      )
      return
    }
    for (const key of claimKeys) pendingClaims.add(key)
    submitting.current = true
    setState({ status: 'pending' })

    function releaseClaim(): void {
      for (const key of claimKeys) pendingClaims.delete(key)
      submitting.current = false
    }

    let hash: Hash
    let claimablePositions: V4PositionDetails[]
    try {
      assertCurrentWallet(address)
      claimablePositions = await readClaimablePositions(
        config,
        chainId,
        positions,
        address,
      )
      if (!claimablePositions.length) {
        throw new Error('These positions no longer have fees to claim.')
      }
      const { timestamp } = await client.getBlock()
      if (deadline <= timestamp) {
        throw new Error('The claim deadline expired. Please try again.')
      }

      const request = {
        account: address,
        to: SUSHISWAP_V4_CL_POSITION_MANAGER[chainId],
        chainId,
        data: getV4ClaimFeesCalldata(claimablePositions, deadline),
        value: 0n,
      }
      await client.call(request)
      assertCurrentWallet(address)
      hash = await sendTransaction(request)
    } catch (error) {
      releaseClaim()
      if (isUserRejectedError(error)) {
        setState({ status: 'idle' })
      } else {
        setState({ status: 'error' })
        logger.error(error, { location: 'useV4ClaimFees', action: 'submit' })
        createErrorToast(
          error instanceof Error ? error.message : 'Could not claim fees.',
          true,
        )
      }
      return
    }

    setState({ hash, status: 'pending' })
    const receipt = waitForSuccessfulReceipt(client, hash)
    void receipt.then(
      ({ transactionHash }) => {
        releaseClaim()
        setState({ hash, confirmedHash: transactionHash, status: 'success' })
        onV4PositionFeesCollected(queryClient, {
          chainId,
          tokenIds: claimablePositions.map(({ tokenId }) => tokenId),
        })
        refetchChain(chainId)
      },
      (error) => {
        releaseClaim()
        setState({ hash, status: 'error' })
        logger.error(error, {
          location: 'useV4ClaimFees',
          action: 'waitForReceipt',
        })
      },
    )

    const now = Date.now()
    void createToast({
      account: address,
      type: 'claimRewards',
      chainId,
      txHash: hash,
      promise: receipt,
      summary: {
        pending: 'Claiming V4 position fees',
        completed: 'Claimed V4 position fees',
        failed: 'Could not claim V4 position fees',
      },
      timestamp: now,
      groupTimestamp: now,
    })
    return hash
  }

  return { ...state, claim, canClaim, isPending, reset }
}
