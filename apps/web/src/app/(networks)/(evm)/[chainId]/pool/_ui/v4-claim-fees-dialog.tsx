'use client'

import type { SushiSwapV4ChainId } from '@sushiswap/graph-client/data-api'
import { Button, Dots, Message } from '@sushiswap/ui'
import { type ReactElement, type ReactNode, useEffect, useMemo } from 'react'
import {
  useV4ClaimFees,
  type V4ClaimPosition,
} from 'src/lib/pool/v4/use-v4-claim-fees'
import {
  DialogConfirm,
  DialogProvider,
  DialogReview,
  DialogType,
  useDialog,
} from 'src/lib/transaction-dialog'
import { Checker } from 'src/lib/wagmi/systems/checker'
import { useAccount } from 'src/lib/wallet/hooks/use-account'
import type { Amount } from 'sushi'
import type { EvmAddress, EvmCurrency } from 'sushi/evm'
import { isAddressEqual } from 'viem'
import { usePrices } from '~evm/_common/ui/price-provider/price-provider/use-prices'
import { ClaimFeesReview } from '~evm/_ui/claim-fees-review'

interface V4ClaimFeesDialogProps {
  chainId: SushiSwapV4ChainId
  owner: EvmAddress | undefined
  positions: readonly V4ClaimPosition[]
  amounts: readonly Amount<EvmCurrency>[]
  children?: ReactNode
  onPendingChange?(pending: boolean): void
}

export function V4ClaimFeesDialog(props: V4ClaimFeesDialogProps): ReactElement {
  return (
    <DialogProvider>
      <V4ClaimFeesDialogContent {...props} />
    </DialogProvider>
  )
}

export function V4ClaimFeesDialogContent({
  chainId,
  owner,
  positions,
  amounts,
  children,
  onPendingChange,
}: V4ClaimFeesDialogProps): ReactElement {
  const { open: isReviewOpen } = useDialog(DialogType.Review)
  const { open: isConfirmOpen } = useDialog(DialogType.Confirm)
  const address = useAccount('evm')
  const wrongWallet = Boolean(
    address && owner && !isAddressEqual(address, owner),
  )
  const payoutAmounts = useMemo(
    () => amounts.filter((amount) => amount.amount > 0n),
    [amounts],
  )
  const { data: prices } = usePrices({ chainId, enabled: isReviewOpen })
  const feeValues = useMemo(
    () =>
      payoutAmounts.map((amount) => {
        const price = prices?.get(amount.currency.wrap().address)
        return price === undefined
          ? undefined
          : Number(amount.toString()) * price
      }),
    [payoutAmounts, prices],
  )

  const { claim, canClaim, isPending, hash, confirmedHash, status, reset } =
    useV4ClaimFees({
      chainId,
      owner,
      positions,
      enabled: isReviewOpen && payoutAmounts.length > 0,
    })
  useEffect(() => {
    onPendingChange?.(isPending)
    return () => onPendingChange?.(false)
  }, [isPending, onPendingChange])

  useEffect(() => {
    if (hash && !isReviewOpen && !isConfirmOpen && !isPending) reset()
  }, [hash, isReviewOpen, isConfirmOpen, isPending, reset])

  return (
    <>
      <DialogReview>
        {({ confirm }) => (
          <>
            {children}
            <ClaimFeesReview
              chainId={chainId}
              version="V4"
              amounts={payoutAmounts}
              feeValues={feeValues}
              hideClose={isPending}
              onEscapeKeyDown={(event) => {
                if (isPending) event.preventDefault()
              }}
              onInteractOutside={(event) => {
                if (isPending) event.preventDefault()
              }}
              options={
                wrongWallet && (
                  <Message size="sm" variant="warning">
                    Connect the wallet that owns these positions to claim fees.
                  </Message>
                )
              }
            >
              <Checker.Connect fullWidth namespace="evm">
                <Checker.Network fullWidth chainId={chainId}>
                  <Button
                    fullWidth
                    size="xl"
                    loading={isPending}
                    disabled={!canClaim || isPending}
                    testId="confirm-claim-v4-fees"
                    type="button"
                    onClick={async () => {
                      if (await claim()) confirm()
                    }}
                  >
                    {isPending ? <Dots>Confirm Claim</Dots> : 'Claim'}
                  </Button>
                </Checker.Network>
              </Checker.Connect>
            </ClaimFeesReview>
          </>
        )}
      </DialogReview>
      <DialogConfirm
        chainId={chainId}
        status={status === 'idle' ? 'pending' : status}
        txHash={confirmedHash ?? hash}
        testId="close-v4-fee-claim"
        successMessage="You successfully claimed your V4 fees"
      />
    </>
  )
}
