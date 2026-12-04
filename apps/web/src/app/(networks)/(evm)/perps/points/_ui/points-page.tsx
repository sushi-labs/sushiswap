'use client'

import { ConnectButton } from 'src/lib/wagmi/components/connect-button'
import { useAccount } from 'src/lib/wallet'
import { PerpsCard } from '~evm/perps/_ui/_common'
import { ClaimSushi } from './claim-sushi'
import { FaqSection } from './faq-section'
import { PointsSummaryCards } from './points-summary-cards'

export function PointsPage() {
  const address = useAccount('evm')

  if (!address) {
    return (
      <>
        <PerpsCard className="flex min-h-[420px] flex-col items-center justify-center gap-4 p-4 text-center">
          <h1 className="text-3xl font-medium">Points</h1>
          <p className="max-w-md text-sm text-perps-muted-50">
            Connect your wallet to view your perps points, see your current
            multiplier, and track your progress.
          </p>
          <ConnectButton
            appearance="perps"
            namespace="evm"
            className="mx-auto"
            variant="perps-default"
          />
        </PerpsCard>
        <div className="mt-4 lg:mt-8">
          <FaqSection />
        </div>
      </>
    )
  }

  return (
    <div className="flex flex-col gap-2 mb-14">
      <div className="flex items-start gap-2 justify-between">
        <h1 className="text-4xl font-medium mb-2">Points</h1>
        <ClaimSushi />
      </div>
      <PointsSummaryCards />
      <div className="mt-4 lg:mt-8">
        <FaqSection />
      </div>
    </div>
  )
}
