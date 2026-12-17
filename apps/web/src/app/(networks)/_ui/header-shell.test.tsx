/** @vitest-environment jsdom */

import { renderToStaticMarkup } from 'react-dom/server'
import { ChainId } from 'sushi'
import { expect, it, vi } from 'vitest'
import { HeaderShell } from './header-shell'

vi.mock('next/navigation', () => ({
  usePathname: () => window.location.pathname,
}))
vi.mock('src/app/_common/navigation', () => ({
  SushiNavigationDropdown: () => null,
}))
vi.mock('./global-search/global-search', () => ({ GlobalSearch: () => null }))

it.each([
  ['/', null],
  ['/ethereum/swap?token0=NATIVE', 'Trade'],
  ['/1/limit', 'Trade'],
  ['/ethereum/explore/pools', 'Pools'],
  ['/ethereum/pool/v3/add', 'Pools'],
  ['/ethereum/vaults', 'More'],
  ['/ethereum/vaults/123', 'More'],
  ['/portfolio', 'Portfolio'],
  ['/ethereum/explore/tokens', null],
])('highlights the current header item on %s', (path, label) => {
  window.history.replaceState(null, '', path)
  const container = document.createElement('div')
  container.innerHTML = renderToStaticMarkup(
    <HeaderShell chainId={ChainId.ETHEREUM} rightElement={null} />,
  )
  const current = container.querySelectorAll(
    'nav a[aria-current="page"], nav button.text-primary',
  )
  expect(Array.from(current, (item) => item.textContent?.trim())).toEqual(
    label ? [label] : [],
  )
})
