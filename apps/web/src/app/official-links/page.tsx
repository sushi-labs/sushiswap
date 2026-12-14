import {
  Container,
  LinkInternal,
  SUSHI_DISCORD_URL,
  SUSHI_GITHUB_URL,
  SUSHI_TELEGRAM_URL,
  typographyVariants,
} from '@sushiswap/ui'
import { SushiIcon } from '@sushiswap/ui/icons/sushi-icon'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CodeXml,
  Handshake,
  LayoutGrid,
  ShieldAlert,
  ShieldCheck,
  Users,
  Vote,
} from 'lucide-react'
import type { Metadata } from 'next'
import type { JSX } from 'react'

export const metadata: Metadata = {
  title: 'Official Links',
  description:
    'Verify official Sushi websites, community channels, support and security resources before connecting your wallet.',
}

const sections = [
  {
    title: 'Products',
    icon: LayoutGrid,
    links: [
      { label: 'Sushi homepage', href: '/' },
      { label: 'Swap', href: '/swap' },
      { label: 'Cross-chain Swap', href: '/cross-chain-swap' },
      { label: 'Perps', href: '/perps' },
      { label: 'Explore Pools', href: '/pools' },
      { label: 'My Positions', href: '/pool' },
      { label: 'Vaults', href: '/ethereum/vaults' },
      { label: 'Portfolio', href: '/portfolio' },
      { label: 'Launchpad', href: '/launch' },
      { label: 'Stake / Sushi Bar', href: '/stake' },
    ],
  },
  {
    title: 'Community',
    icon: Users,
    links: [
      { label: 'X (@SushiSwap)', href: 'https://x.com/sushiswap' },
      { label: 'Discord Support', href: SUSHI_DISCORD_URL },
      { label: 'Telegram Community', href: SUSHI_TELEGRAM_URL },
      {
        label: 'Official YouTube',
        href: 'https://www.youtube.com/@SushiSwapOfficial',
      },
      {
        label: 'Building Sushi playlist',
        href: 'https://www.youtube.com/playlist?list=PLP2fphvVg_a7OcXeRU4xuG5OONKMdCrXz',
      },
    ],
  },
  {
    title: 'Resources',
    icon: BookOpen,
    links: [
      { label: 'Help Center', href: '/faq' },
      { label: 'Academy', href: '/academy' },
      { label: 'Blog', href: '/blog' },
      {
        label: 'The Sushi Express',
        href: 'https://sushiexpress.substack.com/',
      },
    ],
  },
  {
    title: 'Governance',
    icon: Vote,
    links: [
      {
        label: 'Snapshot Voting',
        href: 'https://snapshot.box/#/s:sushigov.eth',
      },
      { label: 'Strategic Reserve', href: '/strategic-reserve' },
    ],
  },
  {
    title: 'Security',
    icon: ShieldCheck,
    links: [
      { label: 'Security & Audits', href: 'https://docs.sushi.com/security' },
      {
        label: 'Bug Bounty',
        href: 'https://immunefi.com/bug-bounty/sushiswap/information/',
      },
      {
        label: 'Avoiding Scams',
        href: '/faq/other/customer-service/protecting-yourself-against-scammers',
      },
    ],
  },
  {
    title: 'Developers',
    icon: CodeXml,
    links: [
      { label: 'Docs', href: 'https://docs.sushi.com/' },
      { label: 'Sushi API', href: 'https://docs.sushi.com/api/swagger' },
      { label: 'GitHub', href: SUSHI_GITHUB_URL },
    ],
  },
  {
    title: 'Partners',
    icon: Handshake,
    links: [
      { label: 'Partner with Sushi', href: '/partner' },
      { label: 'Token Listing', href: '/tokenlist-request' },
    ],
  },
]

function OfficialLink({
  label,
  href,
}: {
  label: string
  href: string
}): JSX.Element {
  const internal = href.startsWith('/')
  const Arrow = internal ? ArrowRight : ArrowUpRight
  const className =
    'group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-3.5 sm:grid-cols-[12rem_minmax(0,1fr)_auto] focus-visible:outline-offset-4'
  const content = (
    <>
      <span className="font-medium group-hover:underline">{label}</span>
      <span className="col-span-2 row-start-2 text-sm text-muted-foreground [overflow-wrap:anywhere] group-hover:text-primary sm:col-span-1 sm:col-start-2 sm:row-start-1">
        {internal ? `https://www.sushi.com${href}` : href}
      </span>
      <Arrow
        aria-hidden="true"
        className="size-4 text-muted-foreground group-hover:text-primary"
      />
    </>
  )

  return internal ? (
    <LinkInternal href={href} className={className} prefetch={false}>
      {content}
    </LinkInternal>
  ) : (
    <a
      href={href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
    >
      {content}
    </a>
  )
}

export default function OfficialLinksPage(): JSX.Element {
  return (
    <Container asChild maxWidth="5xl" className="px-4 py-10 sm:px-6 sm:py-16">
      <main>
        <header className="flex items-center gap-3">
          <SushiIcon aria-hidden="true" className="w-9 md:w-12" />
          <h1 className={typographyVariants({ variant: 'h1' })}>
            Official Links
          </h1>
        </header>
        <div className="mt-6 flex items-start gap-3 rounded-2xl bg-muted p-4">
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <p className="text-pretty text-sm leading-relaxed">
            <strong>Stay safe.</strong> Sushi support will never DM you first or
            ask for your seed phrase or private keys. Always verify links before
            connecting your wallet.
          </p>
        </div>
        <div className="mt-6 grid gap-8 lg:mt-10 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12">
          <nav
            aria-label="On this page"
            className="flex flex-wrap gap-x-5 gap-y-1 lg:sticky lg:top-8 lg:flex-col lg:self-start"
          >
            {sections.map(({ title, icon: Icon }) => (
              <a
                key={title}
                href={`#${title.toLowerCase()}`}
                className="flex items-center gap-3 py-2 text-sm font-medium text-muted-foreground hover:text-primary"
              >
                <Icon aria-hidden="true" className="hidden size-4 lg:block" />
                {title}
              </a>
            ))}
          </nav>
          <div className="min-w-0 space-y-10">
            {sections.map(({ title, links }) => (
              <section key={title} aria-labelledby={title.toLowerCase()}>
                <h2
                  id={title.toLowerCase()}
                  className={typographyVariants({ variant: 'h3' })}
                >
                  {title}
                </h2>
                <ul className="mt-3 divide-y divide-accent border-y border-accent">
                  {links.map(({ label, href }) => (
                    <li key={href}>
                      <OfficialLink label={label} href={href} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </main>
    </Container>
  )
}
