import { Card, FormSection } from '@sushiswap/ui'
import type { ReactElement, ReactNode } from 'react'

export function PoolPairCard({
  tokenSelection,
  feeSelection,
  showPairHint,
}: {
  tokenSelection: ReactNode
  feeSelection: ReactNode
  showPairHint: boolean
}): ReactElement {
  return (
    <Card variant="outline" className="divide-y divide-accent px-4 sm:px-6">
      <div className="grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-x-8">
        <div className="py-3">{tokenSelection}</div>
        <div className="border-t border-accent py-3 md:border-t-0">
          <FormSection
            title="Fee tier"
            description="Choose a fee tier for your pair. Lower fees suit stable pairs and higher fees suit more volatile pairs."
          >
            <div
              className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
              role="group"
              aria-label="Fee tier"
            >
              {feeSelection}
            </div>
          </FormSection>
        </div>
      </div>
      {showPairHint && (
        <p className="py-4 text-sm text-muted-foreground">
          Select a token pair to set the price range and deposit amounts.
        </p>
      )}
    </Card>
  )
}
