import type { ReactElement } from 'react'
import { officialLinks } from '../../_common/official-links'
import { ResourceCards } from '../../(landing)/components/resource-cards'

const links = [
  { title: 'App', href: officialLinks.home },
  { title: 'Docs', href: officialLinks.docs },
  { title: 'Governance', href: officialLinks.snapshot },
  { title: 'X', href: officialLinks.x },
  { title: 'Telegram', href: officialLinks.telegram },
  { title: 'GitHub', href: officialLinks.github },
].map(({ title, href }) => {
  const { host, pathname } = new URL(href, 'https://sushi.com')
  return {
    title,
    href,
    description: host + pathname.replace(/\/$/, ''),
    newTab: !href.startsWith('/'),
  }
})

export function OfficialLinks(): ReactElement {
  return <ResourceCards resources={links} compact />
}
