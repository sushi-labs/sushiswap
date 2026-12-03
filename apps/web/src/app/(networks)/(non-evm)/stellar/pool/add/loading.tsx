import { FormSection, SkeletonBox } from '@sushiswap/ui'
import type { ReactElement } from 'react'
import { FeeTierCard } from 'src/lib/components/fee-tier-card'
import { FEE_TIERS } from '~stellar/_common/lib/utils/ticks'
import { PoolPairCard } from './_ui/pool-pair-card'

export default function Loading(): ReactElement {
  return (
    <>
      <span role="status" className="sr-only">
        Loading the add liquidity form
      </span>
      <div aria-busy="true">
        <PoolPairCard
          showPairHint
          tokenSelection={
            <FormSection
              title="Tokens"
              description="Which token pair would you like to add liquidity to?"
            >
              <div className="flex flex-wrap gap-3" aria-hidden="true">
                <SkeletonBox className="h-10 w-36 !rounded-full" />
                <SkeletonBox className="h-10 w-36 !rounded-full" />
              </div>
            </FormSection>
          }
          feeSelection={FEE_TIERS.map((tier) => (
            <FeeTierCard
              key={tier.value}
              fee={tier.value}
              description={tier.description}
            />
          ))}
        />
      </div>
    </>
  )
}
