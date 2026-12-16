import { buttonVariants } from '@sushiswap/ui'
import type { Metadata } from 'next'
import type { ReactElement, ReactNode } from 'react'
import { officialLinks } from '../_common/official-links'
import { LandingSection } from '../(landing)/components/landing-section'
import { PageHero } from '../(landing)/components/page-hero'
import { BountyRewards } from './components/bounty-rewards'
import { OfficialLinks } from './components/official-links'

const title = 'Security at Sushi'
const description =
  "Your funds stay in your wallet. Here's how Sushi protects the contracts you trade through."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/security' },
}

const actionClassName = 'w-full !px-5 text-[15px] sm:w-fit'
const primaryAction = buttonVariants({ size: 'lg', className: actionClassName })

interface SecuritySectionProps {
  id: string
  title: string
  description: string
  children?: ReactNode
}

function SecuritySection({
  id,
  title,
  description,
  children,
}: SecuritySectionProps): ReactElement {
  return (
    <LandingSection
      id={id}
      title={title}
      className="max-lg:py-10 last:pb-16 lg:last:pb-[120px]"
      titleClassName="text-[1.625rem] tracking-[-0.02em] lg:text-[clamp(1.625rem,2.5vw,2rem)]"
    >
      <div className="flex flex-col gap-5 lg:gap-6">
        <p className="max-w-screen-sm text-muted-foreground">{description}</p>
        {children}
      </div>
    </LandingSection>
  )
}

export default function SecurityPage(): ReactElement {
  return (
    <main>
      <PageHero
        titleId="security-title"
        title={title}
        description={description}
      />
      <SecuritySection
        id="bug-bounty"
        title="$200,000 bug bounty on Immunefi"
        description="Sushi has run a bug bounty on Immunefi since March 2021. Security researchers who find a vulnerability in Sushi's contracts are paid by severity."
      >
        <BountyRewards />
        <p className="max-w-screen-sm text-[15px] leading-[1.55] text-muted-foreground">
          <strong className="font-medium text-primary">Scope:</strong> Covers
          Sushi's Constant Product AMM, Concentrated Liquidity AMM and
          RedSnwapper contracts across 15 networks.
        </p>
        <a
          href={officialLinks.bugBounty}
          target="_blank"
          rel="noopener noreferrer"
          className={primaryAction}
        >
          View the bounty on Immunefi
        </a>
      </SecuritySection>
      <SecuritySection
        id="non-custodial"
        title="Non-custodial by design"
        description="Sushi never holds your funds. You connect your own wallet, approve every transaction yourself, and swaps settle onchain."
      />
      <SecuritySection
        id="token-risk-checks"
        title="Token risk checks"
        description="Sushi checks tokens with Go+ Security, so you can see risk warnings before you swap."
      />
      <SecuritySection
        id="official-links"
        title="Official links"
        description="Fake Sushi sites exist. Only use the links below, and never share your seed phrase."
      >
        <OfficialLinks />
      </SecuritySection>
      <SecuritySection
        id="report"
        title="Report a vulnerability"
        description="Submit through Immunefi or email security@sushi.com."
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <a
            href="https://bugs.immunefi.com/dashboard/new-submission"
            target="_blank"
            rel="noopener noreferrer"
            className={primaryAction}
          >
            Submit on Immunefi
          </a>
          <a
            href="mailto:security@sushi.com"
            className={buttonVariants({
              variant: 'secondary',
              size: 'lg',
              className: actionClassName,
            })}
          >
            Email security@sushi.com
          </a>
        </div>
      </SecuritySection>
    </main>
  )
}
