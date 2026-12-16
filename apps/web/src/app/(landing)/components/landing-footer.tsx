import {
  buttonVariants,
  Container,
  LinkInternal,
  SOCIAL_NAVIGATION_LINKS,
  SUSHI_TELEGRAM_URL,
} from '@sushiswap/ui'
import { SushiWithTextIcon } from '@sushiswap/ui/icons/sushi-with-text-icon'
import type { ReactElement } from 'react'

const linkGroups = [
  {
    title: 'Products',
    links: [
      { label: 'Swap', href: '/swap' },
      { label: 'Cross-chain swap', href: '/cross-chain-swap' },
      { label: 'Perps', href: '/perps' },
      { label: 'Pools', href: '/ethereum/explore/pools' },
      { label: 'Vaults', href: '/ethereum/vaults' },
      { label: 'App', href: '/swap' },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'Blog', href: '/blog' },
      { label: 'Academy', href: '/academy' },
      { label: 'Docs', href: 'https://docs.sushi.com' },
      { label: 'Help center', href: '/faq' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: 'https://docs.sushi.com/what-is-sushi' },
      { label: 'Contact', href: SUSHI_TELEGRAM_URL },
    ],
  },
  {
    title: 'Security',
    links: [
      { label: 'Official links', href: '/official-links' },
      { label: 'Bug Bounty', href: '/security' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Terms', href: '/legal/terms-of-service' },
      { label: 'Privacy', href: '/legal/privacy-policy' },
    ],
  },
]

export function LandingFooter(): ReactElement {
  return (
    <footer className="border-t border-accent">
      <Container
        maxWidth="7xl"
        className="px-4 pb-10 pt-12 sm:px-6 lg:pb-12 lg:pt-16 xl:px-10"
      >
        <div className="grid gap-8 lg:grid-cols-[minmax(0,15fr)_minmax(0,43fr)] lg:gap-10">
          <LinkInternal
            href="/"
            aria-label="Sushi home"
            className="inline-flex w-fit self-start"
          >
            <SushiWithTextIcon width={90} aria-hidden="true" />
          </LinkInternal>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5"
          >
            {linkGroups.map(({ title, links }) => (
              <div key={title}>
                <h2 className="text-sm font-semibold">{title}</h2>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {links.map(({ label, href }) => (
                    <li key={label}>
                      <LinkInternal
                        href={href}
                        className="hover:text-primary hover:underline"
                      >
                        {label}
                      </LinkInternal>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <ul className="mt-6 flex flex-wrap gap-1.5 border-t border-accent pt-6">
          {SOCIAL_NAVIGATION_LINKS.map(({ title, href, icon: Icon }) => (
            <li key={title}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={title}
                className={buttonVariants({
                  variant: 'outline',
                  size: 'sm',
                  className: 'w-9 !bg-secondary !p-0 hover:!bg-muted',
                })}
              >
                <Icon className="size-4" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
          Supported chains: Ethereum, Arbitrum, Base, Optimism, Polygon, BNB
          Smart Chain, Avalanche, Solana, Linea, Scroll, zkSync, Mantle, Blast,
          Sonic, Gnosis, Celo, Katana, HyperEVM, ApeChain, Rootstock, and more.
        </p>
      </Container>
    </footer>
  )
}
