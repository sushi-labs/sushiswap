'use client'

import {
  LinkInternal,
  Tabs,
  TabsList,
  TabsTrigger,
  Toggle,
  ToggleGroup,
} from '@sushiswap/ui'
import { useSearchParams } from 'next/navigation'

const LINKS = [
  { page: 'explore', label: 'Explore', href: '/stellar/explore/pools' },
  { page: 'positions', label: 'My Positions', href: '/stellar/pool' },
] as const

interface LiquidityNavigationProps {
  activePage: (typeof LINKS)[number]['page']
}

export function LiquidityNavigation(
  props: LiquidityNavigationProps,
): React.JSX.Element {
  const search = useSearchParams().toString()
  return <LiquidityNavigationLinks {...props} search={search} />
}

export function LiquidityNavigationFallback(
  props: LiquidityNavigationProps,
): React.JSX.Element {
  return <LiquidityNavigationLinks {...props} search="" isLoading />
}

function LiquidityNavigationLinks({
  activePage,
  search,
  isLoading,
}: LiquidityNavigationProps & {
  search: string
  isLoading?: boolean
}): React.JSX.Element {
  const links = LINKS.map((link) => ({
    ...link,
    href:
      link.page === activePage && search ? `${link.href}?${search}` : link.href,
  }))

  return (
    <nav aria-label="Liquidity" inert={isLoading}>
      <div className="hidden md:block">
        <ToggleGroup className="h-fit w-fit" variant="rounded">
          {links.map(({ href, label, page }) => (
            <Toggle
              key={page}
              asChild
              pressed={activePage === page}
              className="w-[120px]"
              variant="rounded"
            >
              <LinkInternal
                href={href}
                shallow
                scroll={false}
                aria-current={activePage === page ? 'page' : undefined}
              >
                {label}
              </LinkInternal>
            </Toggle>
          ))}
        </ToggleGroup>
      </div>
      <Tabs className="md:hidden" value={activePage}>
        <TabsList variant="underline">
          {links.map(({ href, label, page }) => (
            <TabsTrigger key={page} asChild variant="underline" value={page}>
              <LinkInternal
                href={href}
                shallow
                scroll={false}
                aria-current={activePage === page ? 'page' : undefined}
              >
                {label}
              </LinkInternal>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </nav>
  )
}
