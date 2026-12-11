import {
  Container,
  LinkInternal,
  SOCIAL_NAVIGATION_LINKS,
  typographyVariants,
} from '@sushiswap/ui'
import type { Metadata } from 'next'
import type { JSX } from 'react'

export const metadata: Metadata = {
  title: 'Official Links',
}

const officialLinks = [
  { label: 'Swap', href: '/swap' },
  { label: 'Perps', href: '/perps' },
  { label: 'XSwap', href: '/cross-chain-swap' },
  { label: 'Pool', href: '/pool' },
  { label: 'Docs', href: 'https://docs.sushi.com/' },
  { label: 'Support', href: 'https://sushi.com/discord' },
  { label: 'Twitter', href: 'https://twitter.com/sushiswap' },
  ...SOCIAL_NAVIGATION_LINKS.filter(
    ({ title }) => title === 'Telegram' || title === 'GitHub',
  ).map(({ title, href }) => ({ label: title, href })),
  { label: 'Newsletter/Substack', href: 'https://sushiexpress.substack.com/' },
  {
    label: 'Building In Public Series',
    href: 'https://www.youtube.com/@alejandromccurry',
  },
  { label: 'Academy', href: '/academy' },
]

const linkClassName = 'break-all text-blue hover:underline'

export default function OfficialLinksPage(): JSX.Element {
  return (
    <Container asChild maxWidth="3xl" className="px-4 py-12 sm:px-6 sm:py-20">
      <main>
        <h1 className={typographyVariants({ variant: 'h1' })}>
          Official Links
        </h1>
        <ul className="mt-8 space-y-5">
          {officialLinks.map(({ label, href }) => (
            <li key={label}>
              <span className="mr-2 font-medium">{label}</span>
              {href.startsWith('/') ? (
                <LinkInternal href={href} className={linkClassName}>
                  https://www.sushi.com{href}
                </LinkInternal>
              ) : (
                <a
                  href={href}
                  className={linkClassName}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {href}
                </a>
              )}
            </li>
          ))}
        </ul>
      </main>
    </Container>
  )
}
