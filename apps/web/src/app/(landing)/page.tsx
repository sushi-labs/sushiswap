import { classNames, LinkInternal } from '@sushiswap/ui'
import { CandleSticksIcon } from '@sushiswap/ui/icons/candle-sticks-icon'
import { SafeIcon } from '@sushiswap/ui/icons/safe-icon'
import { SwitchIcon } from '@sushiswap/ui/icons/switch-icon'
import { WaterIcon } from '@sushiswap/ui/icons/water-icon'
import {
  ArrowRight,
  ChartPie,
  CircleHelp,
  Code,
  GraduationCap,
  Pencil,
  ShieldCheck,
} from 'lucide-react'
import type { Metadata } from 'next'
import type { ReactElement } from 'react'
import { ExploreTokens } from './components/explore-tokens'
import { sectionFadeDelay } from './components/fade-in-section'
import { Hero } from './components/hero'
import { LandingLinkCard } from './components/landing-card'
import { LandingFaq } from './components/landing-faq'
import { LandingSection } from './components/landing-section'
import { RollingStat } from './components/rolling-stat'

const description =
  'Swap, trade perps and launch tokens on Sushi, a multi-chain DEX.'

export const metadata: Metadata = {
  title: 'Sushi | Swap, Bridge and Trade Crypto',
  description,
  alternates: { canonical: '/' },
}

const mobileSectionSpacing = 'max-lg:gap-6 max-lg:py-14'

const products = [
  {
    title: 'Trade',
    icon: <SwitchIcon className="size-9" />,
    featured: true,
    href: '/swap',
    description:
      'Swap any token on 30+ chains. Sushi routes each trade across DEXs for the best available rate, including cross-chain swaps.',
  },
  {
    title: 'Perps',
    icon: <CandleSticksIcon className="size-6" />,
    href: '/perps',
    description:
      'Trade perps powered by Hyperliquid. Long or short from the same wallet.',
  },
  {
    title: 'Pools',
    icon: <WaterIcon className="size-6" />,
    href: '/ethereum/explore/pools',
    description:
      'Provide liquidity and earn a share of the trading fees from every swap in your pool.',
  },
  {
    title: 'Vaults',
    icon: <SafeIcon className="size-6" />,
    href: '/ethereum/vaults',
    description:
      'Deposit into managed liquidity vaults instead of running positions yourself.',
  },
  {
    title: 'Portfolio',
    icon: <ChartPie className="size-6" />,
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
    title: 'Official links',
    icon: <ShieldCheck className="size-6" />,
    featured: true,
    href: '/official-links',
    description:
      'The only real Sushi sites and socials. Check here before you connect a wallet.',
  },
  {
    title: 'Help center',
    icon: <CircleHelp className="size-6" />,
    href: '/faq',
    description: 'Answers to common questions and support.',
  },
  {
    title: 'Blog',
    icon: <Pencil className="size-6" />,
    href: '/blog',
    description: 'Product updates and guides.',
  },
  {
    title: 'Academy',
    icon: <GraduationCap className="size-6" />,
    href: '/academy',
    description: 'DeFi explained, from swaps to liquidity pools.',
  },
  {
    title: 'Docs',
    icon: <Code className="size-6" />,
    href: 'https://docs.sushi.com',
    description: 'Build with Sushi.',
  },
]

export default function LandingPage(): ReactElement {
  return (
    <main className="dark:bg-[#161616]">
      <Hero />
      <LandingSection
        id="products"
        title={description}
        className={classNames(
          mobileSectionSpacing,
          'lg:pb-10 lg:pt-20 motion-safe:[html:has(&:target)]:scroll-smooth',
        )}
      >
        <ul className="grid gap-3 sm:grid-cols-2 lg:gap-4">
          {products.map((product) => (
            <LandingLinkCard
              key={product.href}
              variant="product"
              {...product}
            />
          ))}
        </ul>
      </LandingSection>
      <LandingSection
        id="explore-tokens"
        title="Explore tokens"
        className={mobileSectionSpacing}
        introduction={
          <>
            <p className="mt-3 text-[15px] text-muted-foreground dark:text-neutral-400">
              Prices, charts and pools for top tokens on Sushi.
            </p>
            <LinkInternal
              href="/ethereum/explore/tokens"
              className="mt-3 inline-flex items-center gap-1 text-[15px] font-medium leading-[18px] hover:underline"
            >
              Explore all tokens{' '}
              <ArrowRight aria-hidden="true" className="size-4" />
            </LinkInternal>
          </>
        }
      >
        <ExploreTokens />
      </LandingSection>
      <div className="border-accent dark:border-white/[0.08] lg:border-y">
        <LandingSection
          id="stats"
          title="Sushi in numbers"
          className={classNames(mobileSectionSpacing, 'lg:!py-24')}
        >
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            {stats.map(({ label, value }, index) => (
              <div
                key={label}
                className="flex flex-col items-start gap-1 border-t border-accent pt-7 [container-type:inline-size] dark:border-white/[0.12]"
              >
                <dt className="order-last text-[13px] leading-4 text-muted-foreground dark:text-neutral-400">
                  {label}
                </dt>
                <dd className="whitespace-nowrap py-[0.1em] text-[min(24.5cqi,2.5rem)] leading-none tracking-[-0.02em] lg:text-[min(24.5cqi,3rem)]">
                  <RollingStat
                    value={value}
                    delay={sectionFadeDelay + index * 0.2}
                  />
                </dd>
              </div>
            ))}
          </dl>
        </LandingSection>
      </div>
      <LandingSection
        id="faq"
        title="Sushi FAQ"
        className={mobileSectionSpacing}
      >
        <LandingFaq />
      </LandingSection>
      <LandingSection
        id="resources"
        title="Learn and get help"
        className={classNames(mobileSectionSpacing, 'lg:pb-[100px]')}
      >
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,2.27fr)_repeat(2,minmax(0,1fr))] lg:gap-4">
          {resources.map((resource) => (
            <LandingLinkCard
              key={resource.href}
              variant="resource"
              {...resource}
            />
          ))}
        </ul>
      </LandingSection>
    </main>
  )
}
