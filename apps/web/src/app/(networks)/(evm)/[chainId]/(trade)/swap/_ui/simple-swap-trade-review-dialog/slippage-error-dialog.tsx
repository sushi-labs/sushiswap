'use client'

import { Button, DialogContent, Message } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { useSlippageTolerance } from 'src/lib/hooks/use-slippage-tolerance'
import { DialogType, useDialog } from 'src/lib/transaction-dialog'
import { SLIPPAGE_WARNING_THRESHOLD } from 'src/lib/wagmi/systems/checker/slippage'
import type { Percent } from 'sushi'
import { useDerivedStateSimpleSwap } from '../derivedstate-simple-swap-provider'
import { TradeHeader } from './trade-header'
import type { SimpleSwapTradeReviewDialogVariant } from './types'

export function SlippageErrorDialog({
  minimumSlippage,
  isWritePending,
  variant,
}: {
  minimumSlippage: Percent | undefined
  isWritePending: boolean
  variant: SimpleSwapTradeReviewDialogVariant
}): ReactElement {
  const {
    state: { slippageToleranceOptions },
  } = useDerivedStateSimpleSwap()
  const [current, { setSlippageTolerance }] = useSlippageTolerance(
    slippageToleranceOptions?.storageKey,
    slippageToleranceOptions?.defaultValue,
  )
  const { setOpen } = useDialog(DialogType.Review)
  const suggestion = minimumSlippage?.gt(current) ? minimumSlippage : undefined

  return (
    <DialogContent variant={variant}>
      <TradeHeader variant={variant} />
      <div className="flex flex-col gap-2">
        <Message variant="warning" size="sm" role="alert" className="!p-4">
          {suggestion ? (
            <p className="text-pretty">
              The swap needs at least{' '}
              <strong>{suggestion.toPercentString()}</strong> slippage. You can
              update this later in settings by clicking the gear icon in the top
              right of the widget.
            </p>
          ) : (
            'The estimated output fell below your minimum. Try adjusting to a higher slippage tolerance in settings.'
          )}
        </Message>
        {suggestion && (
          <Button
            type="button"
            size="xl"
            fullWidth
            variant={variant === 'perps' ? 'perps-default' : 'default'}
            disabled={isWritePending}
            onClick={() => {
              setSlippageTolerance(suggestion.toString())
              // Return to the existing high-slippage confirmation before review.
              if (suggestion.gte(SLIPPAGE_WARNING_THRESHOLD)) setOpen(false)
            }}
          >
            Set slippage to {suggestion.toPercentString()}
          </Button>
        )}
      </div>
    </DialogContent>
  )
}
