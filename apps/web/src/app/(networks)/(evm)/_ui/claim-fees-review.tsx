import {
  Currency,
  DialogContent,
  type DialogContentProps,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'
import type { Amount } from 'sushi'
import { type EvmChainId, type EvmCurrency, getEvmChainById } from 'sushi/evm'

interface ClaimFeesReviewProps
  extends Pick<
    DialogContentProps,
    'hideClose' | 'onEscapeKeyDown' | 'onInteractOutside'
  > {
  chainId: EvmChainId
  version: 'V3' | 'V4'
  amounts: readonly Amount<EvmCurrency>[]
  feeValues: readonly (number | undefined)[]
  options?: ReactNode
  children: ReactNode
}

export function ClaimFeesReview({
  chainId,
  version,
  amounts,
  feeValues,
  options,
  children,
  ...contentProps
}: ClaimFeesReviewProps): ReactElement {
  const totalFeeValue = feeValues.reduce<number>(
    (total, value) => total + (value ?? 0),
    0,
  )

  return (
    <DialogContent {...contentProps}>
      <DialogHeader>
        <DialogTitle>Claim {version} Fees</DialogTitle>
        <DialogDescription>
          On {getEvmChainById(chainId).name}
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between p-4 rounded-2xl bg-secondary border border-accent">
          <span className="font-semibold text-sm text-primary">
            Total Value
          </span>
          <span className="font-semibold text-sm text-primary">
            {feeValues.includes(undefined)
              ? '—'
              : `$${totalFeeValue.toFixed(2)}`}
          </span>
        </div>
        <div className="flex flex-col gap-3 p-4 rounded-2xl bg-secondary border border-accent">
          <span className="text-xs text-muted-foreground">
            {amounts.length
              ? "You'll receive collected fees:"
              : 'No fees to claim'}
          </span>
          <div className="flex flex-col gap-4">
            {amounts.map((amount, index) => (
              <div
                key={amount.currency.id}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <Currency.Icon
                    currency={amount.currency}
                    width={18}
                    height={18}
                  />
                  <span className="text-sm text-muted-foreground font-medium">
                    {amount.currency.symbol}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-primary font-semibold">
                    {amount.toSignificant(6)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {feeValues[index] === undefined
                      ? '—'
                      : `$${feeValues[index].toFixed(1)}`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
        {options}
      </div>
      <DialogFooter>{children}</DialogFooter>
    </DialogContent>
  )
}
