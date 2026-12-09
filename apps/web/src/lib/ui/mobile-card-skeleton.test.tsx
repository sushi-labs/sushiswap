import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { MobileCardSkeleton } from '../../../../../packages/ui/src/components/mobile-table/mobile-card-skeleton'

it('keeps three anonymous cells and a trailing circle by default', () => {
  const markup = renderToStaticMarkup(<MobileCardSkeleton />)

  expect(markup.match(/animate-pulse/g)).toHaveLength(7)
  expect(markup).toContain('width:32px')
})

it('renders labels and placeholders for the first three mobile columns', () => {
  const markup = renderToStaticMarkup(
    <MobileCardSkeleton
      cells={[
        { id: 'pool', label: 'Pool', placeholder: <span>Pool loading</span> },
        { id: 'price', label: 'Price' },
        { id: 'volume', label: 'Volume' },
        { id: 'liquidity', label: 'Liquidity' },
      ]}
    />,
  )

  expect(markup).toContain('>Pool<')
  expect(markup).toContain('<span>Pool loading</span>')
  expect(markup).toContain('>Price<')
  expect(markup).toContain('>Volume<')
  expect(markup).not.toContain('Liquidity')
  expect(markup).toContain('width:26px')
})
