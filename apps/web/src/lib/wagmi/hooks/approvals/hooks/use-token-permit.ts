'use client'

import type { TTLStorageKey } from '@sushiswap/hooks'
import { createErrorToast } from '@sushiswap/notifications'
import { useCallback, useMemo, useState } from 'react'
import { isUserRejectedError } from 'src/lib/wagmi/errors'
import { useConnection } from 'src/lib/wallet/hooks/use-connection'
import type { Amount } from 'sushi'
import {
  type EvmAddress,
  EvmChainId,
  type EvmCurrency,
  eip2612Abi_nonces,
} from 'sushi/evm'
import { hexToSignature } from 'viem'
import { useReadContract, useSignTypedData } from 'wagmi'
import {
  useApprovedActions,
  useSignature,
} from '../../../systems/checker/provider'
import { useTransactionDeadline } from '../../utils/hooks/use-transaction-deadline'
import { getTokenPermitId, isTokenPermitChainValid } from './token-permit-id'
import { ApprovalState } from './use-token-approval'

export enum PermitType {
  AMOUNT = 1,
  ALLOWED = 2,
}

export interface PermitInfo {
  type: PermitType
  name: string
  // version is optional, and if omitted, will not be included in the domain
  version?: string
}

const EIP712_DOMAIN_TYPE = [
  { name: 'name', type: 'string' },
  { name: 'version', type: 'string' },
  { name: 'chainId', type: 'uint256' },
  { name: 'verifyingContract', type: 'address' },
] as const

const EIP712_DOMAIN_TYPE_NO_VERSION = [
  { name: 'name', type: 'string' },
  { name: 'chainId', type: 'uint256' },
  { name: 'verifyingContract', type: 'address' },
]

const EIP2612_TYPE = [
  { name: 'owner', type: 'address' },
  { name: 'spender', type: 'address' },
  { name: 'value', type: 'uint256' },
  { name: 'nonce', type: 'uint256' },
  { name: 'deadline', type: 'uint256' },
]

const PERMIT_ALLOWED_TYPE = [
  { name: 'holder', type: 'address' },
  { name: 'spender', type: 'address' },
  { name: 'nonce', type: 'uint256' },
  { name: 'expiry', type: 'uint256' },
  { name: 'allowed', type: 'bool' },
]

interface UseTokenPermitParams {
  spender: EvmAddress | undefined
  amount: Amount<EvmCurrency> | undefined
  enabled?: boolean
  permitInfo: PermitInfo
  ttlStorageKey: TTLStorageKey
  tag: string
}

export const useTokenPermit = ({
  amount,
  spender,
  enabled = true,
  permitInfo,
  ttlStorageKey,
  tag,
}: UseTokenPermitParams) => {
  const { address, chainId } = useConnection()
  const targetChainId = amount?.currency.chainId
  const tokenAddress = amount?.currency.wrap().address
  const permitId = getTokenPermitId(tag, targetChainId, tokenAddress)

  const [pending, setPending] = useState(false)

  const { signature } = useSignature(permitId)

  const { setSignature } = useApprovedActions(permitId)

  const { signTypedDataAsync } = useSignTypedData()

  const { data: transactionDeadline } = useTransactionDeadline({
    chainId: targetChainId ?? EvmChainId.ETHEREUM,
    storageKey: ttlStorageKey,
    enabled: Boolean(enabled && targetChainId),
  })

  const { data: nonce, isLoading: isNonceLoading } = useReadContract({
    chainId: targetChainId,
    address: tokenAddress,
    abi: eip2612Abi_nonces,
    functionName: 'nonces',
    args: address ? [address] : undefined,
    query: {
      enabled: Boolean(enabled && amount && address),
    },
  })

  const onPermit = useCallback(async () => {
    if (
      !amount ||
      !transactionDeadline ||
      !targetChainId ||
      chainId !== targetChainId ||
      !address ||
      !spender ||
      nonce === undefined
    )
      return

    setPending(true)

    const allowed = permitInfo.type === PermitType.ALLOWED
    const types = {
      EIP712Domain: permitInfo.version
        ? EIP712_DOMAIN_TYPE
        : EIP712_DOMAIN_TYPE_NO_VERSION,
      Permit: allowed ? PERMIT_ALLOWED_TYPE : EIP2612_TYPE,
    }
    const domain = permitInfo.version
      ? {
          name: permitInfo.name,
          version: permitInfo.version,
          chainId: targetChainId,
          verifyingContract: tokenAddress,
        }
      : ({
          name: permitInfo.name,
          chainId: targetChainId,
          verifyingContract: tokenAddress,
        } as any)
    const message = allowed
      ? {
          holder: address,
          spender,
          allowed,
          nonce,
          expiry: transactionDeadline,
        }
      : {
          owner: address,
          spender,
          value: amount.amount,
          nonce,
          deadline: transactionDeadline,
        }

    try {
      const signedData = await signTypedDataAsync({
        account: address,
        primaryType: 'Permit',
        types,
        domain,
        message,
      })

      setSignature({ ...hexToSignature(signedData), message, domain })
    } catch (e) {
      if (e instanceof Error) {
        if (!isUserRejectedError(e)) {
          createErrorToast(e.message, true)
        }
      }
    } finally {
      setPending(false)
    }
  }, [
    amount,
    transactionDeadline,
    permitInfo,
    chainId,
    targetChainId,
    tokenAddress,
    spender,
    address,
    signTypedDataAsync,
    setSignature,
    nonce,
  ])

  const isSignatureDataValid =
    transactionDeadline &&
    amount &&
    isTokenPermitChainValid({
      activeChainId: chainId,
      signatureChainId: signature?.domain?.chainId,
      targetChainId,
    }) &&
    signature?.domain?.verifyingContract === tokenAddress &&
    signature?.message &&
    signature.message.owner === address &&
    signature.message.nonce === nonce &&
    signature.message.spender === spender &&
    ('allowed' in signature.message ||
      (signature.message.value as bigint) === amount.amount) &&
    (('deadline' in signature.message &&
      (signature.message.deadline as bigint) >=
        Math.floor(Date.now() / 1000)) ||
      ('expiry' in signature.message &&
        (signature.message.expiry as bigint) >= Math.floor(Date.now() / 1000)))

  return useMemo<[ApprovalState, { write: undefined | (() => void) }]>(() => {
    let state = ApprovalState.UNKNOWN
    if (isSignatureDataValid) state = ApprovalState.APPROVED
    else if (pending) state = ApprovalState.PENDING
    else if (isNonceLoading) state = ApprovalState.LOADING
    else state = ApprovalState.NOT_APPROVED

    return [state, { write: onPermit }]
  }, [pending, isNonceLoading, isSignatureDataValid, onPermit])
}
