'use client'

import {
  Button,
  classNames,
  type NavigationElement,
  NavigationElementType,
  NavigationListItem,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuPrimitive,
  navigationElementShowMap,
  navigationMenuTriggerStyle,
} from '@sushiswap/ui'
import { DownTriangleIcon } from '@sushiswap/ui/icons/down-triangle-icon'
import { SushiWithTextIcon } from '@sushiswap/ui/icons/sushi-with-text-icon'
import { usePathname } from 'next/navigation'
import { Suspense } from 'react'

interface TerminalLink {
  title: string
  href: string
  description: string
}

function terminalLinks(root: string): TerminalLink[] {
  return [
    {
      title: 'Discover',
      href: root,
      description: 'Find pools ranked by live activity.',
    },
    {
      title: 'Portfolio',
      href: `${root}/portfolio`,
      description: 'Track your holdings on this chain.',
    },
  ]
}

/** The link owning `pathname`: the longest href it starts with. */
function activeHref(
  pathname: string,
  links: readonly TerminalLink[],
): string | undefined {
  return links
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href
}

function DesktopLink({
  link,
  active,
}: {
  link: TerminalLink
  active: boolean
}) {
  return (
    <NavigationMenuLink
      href={link.href}
      aria-current={active ? 'page' : undefined}
      className={classNames(
        navigationMenuTriggerStyle,
        'focus:bg-transparent hover:!bg-secondary',
        active ? 'text-primary' : 'text-muted-foreground',
      )}
    >
      {link.title}
    </NavigationMenuLink>
  )
}

function ActiveDesktopLink({
  link,
  links,
}: {
  link: TerminalLink
  links: readonly TerminalLink[]
}) {
  const pathname = usePathname()
  return (
    <DesktopLink
      link={link}
      active={activeHref(pathname, links) === link.href}
    />
  )
}

export function terminalHeaderElements({
  homeHref,
  root,
}: {
  homeHref: string
  root: string
}): NavigationElement[] {
  const links = terminalLinks(root)
  const menuLinks = [
    { title: 'Swap', href: homeHref, description: 'Return to SushiSwap.' },
    ...links,
  ]

  return [
    {
      show: 'mobile',
      type: NavigationElementType.Custom,
      item: (
        <NavigationMenuItem className={NavigationElementType.Custom}>
          <NavigationMenuPrimitive.Trigger asChild>
            <Button variant="ghost" className="ml-1">
              <SushiWithTextIcon width={80} />
              <DownTriangleIcon width={6} height={6} />
            </Button>
          </NavigationMenuPrimitive.Trigger>
          <NavigationMenuContent>
            <ul className="w-[260px] gap-3 p-4">
              {menuLinks.map((item) => (
                <NavigationListItem
                  key={item.title}
                  title={item.title}
                  href={item.href}
                >
                  {item.description}
                </NavigationListItem>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
      ),
    },
    ...links.map<NavigationElement>((link) => ({
      show: 'desktop',
      type: NavigationElementType.Custom,
      item: (
        <NavigationMenuItem
          key={link.title}
          className={navigationElementShowMap.desktop}
        >
          {/* Reading the pathname suspends during prerender. */}
          <Suspense fallback={<DesktopLink link={link} active={false} />}>
            <ActiveDesktopLink link={link} links={links} />
          </Suspense>
        </NavigationMenuItem>
      ),
    })),
  ]
}
