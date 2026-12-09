'use client'

import { ArrowsRightLeftIcon } from '@heroicons/react/24/outline'
import { Button, FormattedNumber, SkeletonText } from '@sushiswap/ui'
import type { ReactElement } from 'react'

export function PositionPriceHeading({
  baseSymbol,
  quoteSymbol,
  currentPrice,
  isLoading,
  onInvert,
}: {
  baseSymbol?: string
  quoteSymbol?: string
  currentPrice?: string | number
  isLoading: boolean
  onInvert: () => void
}): ReactElement {
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <h2 className="text-sm text-muted-foreground">Current price</h2>
      {currentPrice !== undefined && baseSymbol && quoteSymbol ? (
        <Button
          type="button"
          variant="blank"
          size={null}
          title="Invert price"
          className="group max-w-full !whitespace-normal rounded text-left !text-xl !font-semibold tracking-tight sm:!text-2xl"
          onClick={onInvert}
        >
          <span className="min-w-0 break-words">
            1 {baseSymbol} = <FormattedNumber number={currentPrice} />{' '}
            {quoteSymbol}
          </span>
          <ArrowsRightLeftIcon
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground group-hover:text-pink"
          />
        </Button>
      ) : isLoading ? (
        <SkeletonText fontSize="2xl" className="w-48 max-w-full" />
      ) : (
        <span className="text-2xl text-muted-foreground">—</span>
      )}
    </div>
  )
}
