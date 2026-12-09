'use client'

import { useCallback, useMemo } from 'react'
import {
  getPermit2PermitBatchTypedData,
  PERMIT2_ADDRESS,
  type Permit2PermitBatch,
  type Permit2PermitDetails,
} from 'src/lib/wagmi/hooks/approvals/permit2'
import type { Amount } from 'sushi'
import {
  type EvmAddress,
  type EvmChainId,
  type EvmCurrency,
  type EvmToken,
  permit2Abi_allowance,
} from 'sushi/evm'
import type { Hex } from 'viem'
import { useReadContracts, useSignTypedData } from 'wagmi'

/** A signed Permit2 `permitBatch`, ready to forward to the spender. */
export interface Permit2PermitBatchSignature {
  owner: EvmAddress
  permitBatch: Permit2PermitBatch
  signature: Hex
}

/** The amounts in `amounts` Permit2 has to move: non-zero ERC20s. */
export function getPermit2TokenAmounts(
  amounts: readonly Amount<EvmCurrency>[],
): Amount<EvmToken>[] {
  return amounts.filter(
    (amount): amount is Amount<EvmToken> =>
      amount.currency.type === 'token' && amount.amount > 0n,
  )
}

interface UsePermit2PermitBatchParams {
  chainId: EvmChainId
  owner: EvmAddress | undefined
  spender: EvmAddress
  /** The most of each currency the call may pull; native ones are skipped. */
  amounts: readonly Amount<EvmCurrency>[]
  /** Unix seconds the permit's allowance and signature stay valid until. */
  deadline: bigint | undefined
}

interface UsePermit2PermitBatchResult {
  /** Undefined while the allowances or the deadline load, or if they failed. */
  isPermitRequired: boolean | undefined
  /** Reading the allowances failed; `refetch` retries. */
  isError: boolean
  refetch: ReturnType<typeof useReadContracts>['refetch']
  /**
   * Asks for a `permitBatch` signature granting what Permit2 allowances lack;
   * undefined if nothing is. Sign right before sending the transaction, whose
   * deadline must not pass the signature's.
   */
  sign(): Promise<Permit2PermitBatchSignature | undefined>
  isSigning: boolean
}

/**
 * The Permit2 allowances `spender` needs from `owner` for `amounts`, and a
 * signature granting them. Permits cover exactly the amounts and expire at
 * `deadline`, mirroring one-time ERC20 approvals. The ERC20 approvals of
 * Permit2 itself are the caller's, e.g. through `Checker.ApproveERC20Multiple`.
 */
export function usePermit2PermitBatch({
  chainId,
  owner,
  spender,
  amounts,
  deadline,
}: UsePermit2PermitBatchParams): UsePermit2PermitBatchResult {
  const tokenAmounts = useMemo(() => getPermit2TokenAmounts(amounts), [amounts])

  const allowances = useReadContracts({
    allowFailure: false,
    contracts: owner
      ? tokenAmounts.map(
          (amount) =>
            ({
              chainId,
              address: PERMIT2_ADDRESS,
              abi: permit2Abi_allowance,
              functionName: 'allowance',
              args: [owner, amount.currency.address, spender],
            }) as const,
        )
      : [],
    query: { enabled: Boolean(owner && tokenAmounts.length) },
  })

  const required = getRequiredPermitDetails(
    tokenAmounts,
    deadline,
    allowances.data,
  )
  const { refetch } = allowances
  const { signTypedDataAsync, isPending } = useSignTypedData()

  const sign = useCallback(async (): Promise<
    Permit2PermitBatchSignature | undefined
  > => {
    if (!owner || !deadline)
      throw new Error('Missing Permit2 owner or deadline')
    if (!tokenAmounts.length) return undefined

    const fresh = await refetch()
    const details = fresh.isSuccess
      ? getRequiredPermitDetails(tokenAmounts, deadline, fresh.data)
      : undefined
    if (!details) throw new Error('The Permit2 allowances could not be checked')
    if (!details.length) return undefined

    const permitBatch: Permit2PermitBatch = {
      details,
      spender,
      sigDeadline: deadline,
    }
    const signature = await signTypedDataAsync({
      account: owner,
      ...getPermit2PermitBatchTypedData({ chainId, permitBatch }),
    })
    return { owner, permitBatch, signature }
  }, [
    chainId,
    deadline,
    owner,
    refetch,
    signTypedDataAsync,
    spender,
    tokenAmounts,
  ])

  return {
    isPermitRequired: required === undefined ? undefined : required.length > 0,
    isError: allowances.isError,
    refetch: allowances.refetch,
    sign,
    isSigning: isPending,
  }
}

function getRequiredPermitDetails(
  tokenAmounts: readonly Amount<EvmToken>[],
  deadline: bigint | undefined,
  allowances: readonly (readonly [bigint, number, number])[] | undefined,
): Permit2PermitDetails[] | undefined {
  if (!tokenAmounts.length) return []
  if (!deadline || allowances?.length !== tokenAmounts.length) return undefined

  return tokenAmounts.flatMap((amount, index) => {
    const [allowed, expiration, nonce] = allowances[index]!
    if (allowed >= amount.amount && BigInt(expiration) >= deadline) return []

    return [
      {
        token: amount.currency.address,
        amount: amount.amount,
        expiration: Number(deadline),
        nonce,
      },
    ]
  })
}
