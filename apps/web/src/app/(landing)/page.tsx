import { Card, Container, classNames, LinkInternal } from '@sushiswap/ui'
import * as motion from 'framer-motion/client'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import type { Metadata } from 'next'
import type { ReactElement, ReactNode } from 'react'
import { ExploreTokens } from './components/explore-tokens'
import { Hero } from './components/hero'
import { LandingFaq } from './components/landing-faq'
import { LandingFooter } from './components/landing-footer'
import { RollingStat } from './components/rolling-stat'

const description =
  'Swap, trade perps and launch tokens on Sushi, a multi-chain DEX.'

const sectionFadeDelay = 0.2

export const metadata: Metadata = {
  title: 'Sushi | Swap, Bridge and Trade Crypto',
  description,
  alternates: { canonical: '/' },
}

const products = [
  {
    title: 'Trade',
    href: '/swap',
    description:
      'Swap any token on 30+ chains. Sushi routes each trade across DEXs for the best available rate, including cross-chain swaps.',
  },
  {
    title: 'Perps',
    href: '/perps',
    description:
      'Trade perps powered by Hyperliquid. Long or short from the same wallet.',
  },
  {
    title: 'Pools',
    href: '/ethereum/explore/pools',
    description:
      'Provide liquidity and earn a share of the trading fees from every swap in your pool.',
  },
  {
    title: 'Vaults',
    href: '/ethereum/vaults',
    description:
      'Deposit into managed liquidity vaults instead of running positions yourself.',
  },
  {
    title: 'Portfolio',
    href: '/portfolio',
    description:
      'See your balances and open positions across chains in one place.',
  },
]

const stats = [
  { label: 'Users', value: '4M+' },
  { label: 'Chains', value: '30+' },
  { label: 'All-time volume', value: '$40B+' },
  { label: 'Total value locked', value: '$250M+' },
]

const resources = [
  {
    title: 'Help center',
    href: '/faq',
    description: 'Answers to common questions and support.',
  },
  { title: 'Blog', href: '/blog', description: 'Product updates and guides.' },
  {
    title: 'Academy',
    href: '/academy',
    description: 'DeFi explained, from swaps to liquidity pools.',
  },
  {
    title: 'Docs',
    href: 'https://docs.sushi.com',
    description: 'Build with Sushi.',
  },
  {
    title: 'Official links',
    href: '/official-links',
    description:
      'The only real Sushi sites and socials. Check here before you connect a wallet.',
  },
]

interface LandingSectionProps {
  id: string
  title: string
  introduction?: ReactNode
  children: ReactNode
  className?: string
  titleClassName?: string
}

function LandingSection({
  id,
  title,
  introduction,
  children,
  className,
  titleClassName = 'text-[1.75rem] tracking-tight lg:text-[2rem]',
}: LandingSectionProps): ReactElement {
  const headingId = `${id}-heading`

  return (
    <Container
      asChild
      maxWidth="7xl"
      className={classNames(
        'grid scroll-mt-14 gap-5 px-4 pb-6 pt-12 sm:px-6 lg:grid-cols-[minmax(0,15fr)_minmax(0,43fr)] lg:gap-10 lg:py-[60px] xl:px-10',
        className,
      )}
    >
      <motion.section
        id={id}
        aria-labelledby={headingId}
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, margin: '0px 0px -80px' }}
        transition={{ delay: sectionFadeDelay, duration: 0.7, ease: 'easeOut' }}
        className="motion-reduce:!opacity-100 [@media(scripting:none)]:!opacity-100"
      >
        <div>
          <h2
            id={headingId}
            className={classNames('font-medium leading-[1.15]', titleClassName)}
          >
            {title}
          </h2>
          {introduction}
        </div>
        <div className="min-w-0">{children}</div>
      </motion.section>
    </Container>
  )
}

export default function LandingPage(): ReactElement {
  return (
    <>
      <main>
        <Hero />
        <LandingSection
          id="products"
          title={description}
          className="lg:pb-10 lg:pt-20 motion-safe:[html:has(&:target)]:scroll-smooth"
        >
          <ul className="divide-y divide-accent border-y border-accent">
            {products.map(({ title, href, description }) => (
              <li key={title}>
                <LinkInternal
                  href={href}
                  className="group grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-1.5 py-5 lg:min-h-[7rem] lg:grid-cols-[minmax(8rem,1fr)_minmax(0,2.25fr)_auto] lg:items-center lg:gap-x-5"
                >
                  <h3 className="text-2xl tracking-tight group-hover:underline lg:text-[2rem]">
                    {title}
                  </h3>
                  <p className="col-span-2 row-start-2 text-sm leading-relaxed text-muted-foreground lg:col-span-1 lg:row-start-1 lg:col-start-2">
                    {description}
                  </p>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="col-start-2 row-start-1 mt-1 size-4 text-muted-foreground group-hover:text-primary lg:col-start-3 lg:mt-0"
                  />
                </LinkInternal>
              </li>
            ))}
          </ul>
        </LandingSection>
        <LandingSection
          id="explore-tokens"
          title="Explore tokens"
          introduction={
            <>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground lg:text-base">
                Prices, charts and pools for top tokens on Sushi.
              </p>
              <LinkInternal
                href="/ethereum/explore/tokens"
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium hover:underline"
              >
                Explore all tokens{' '}
                <ArrowRight aria-hidden="true" className="size-4" />
              </LinkInternal>
            </>
          }
        >
          <ExploreTokens />
        </LandingSection>
        <LandingSection
          id="stats"
          title="Sushi in numbers"
          titleClassName="text-sm"
        >
          <dl className="grid grid-cols-2 gap-x-3 gap-y-6 text-left lg:grid-cols-4 lg:gap-6">
            {stats.map(({ label, value }, index) => (
              <div
                key={label}
                className="flex flex-col gap-1.5 border-t border-accent pt-6"
              >
                <dt className="order-last text-xs text-muted-foreground">
                  {label}
                </dt>
                <dd className="whitespace-nowrap text-4xl leading-none tracking-tight lg:text-[clamp(2rem,3.7vw,3.5rem)]">
                  <RollingStat
                    value={value}
                    delay={sectionFadeDelay + index * 0.2}
                  />
                </dd>
              </div>
            ))}
          </dl>
        </LandingSection>
        <LandingSection id="faq" title="Sushi FAQ">
          <LandingFaq />
        </LandingSection>
        <LandingSection
          id="resources"
          title="Learn and get help"
          className="pb-16 lg:pb-[100px]"
        >
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
            {resources.map(({ title, href, description }) => (
              <li key={title}>
                <LinkInternal
                  href={href}
                  className="group block h-full rounded-[20px]"
                >
                  <Card className="h-full min-h-[120px] !rounded-[20px] p-5 transition-colors group-hover:bg-muted lg:min-h-[140px] lg:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-lg font-semibold group-hover:underline">
                        {title}
                      </h3>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                      />
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  </Card>
                </LinkInternal>
              </li>
            ))}
          </ul>
        </LandingSection>
      </main>
      <LandingFooter />
    </>
  )
}
