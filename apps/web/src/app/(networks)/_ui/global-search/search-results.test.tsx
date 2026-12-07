/** @vitest-environment jsdom */

import type { GlobalSearchResult } from '@sushiswap/graph-client/data-api'
import { act, type ComponentProps, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SearchResults } from './search-results'

const { useGlobalSearch } = vi.hoisted(() => ({ useGlobalSearch: vi.fn() }))

vi.mock('src/lib/hooks/api/use-global-search', () => ({ useGlobalSearch }))
vi.mock('@sushiswap/ui', () => ({
  Button: ({ children, onClick, disabled }: ComponentProps<'button'>) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}))
vi.mock('./search-result-list', () => ({
  SearchResultList: ({ results }: { results: GlobalSearchResult }) => (
    <ul>
      {results.tokens.map(({ id, name }) => (
        <li key={id}>{name}</li>
      ))}
    </ul>
  ),
  SearchStatus: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
}))
vi.mock('./search-results-skeleton', () => ({
  SearchResultsSkeleton: () => null,
}))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

describe('SearchResults pagination', () => {
  const fetchNextPage = vi.fn()
  const observe = vi.fn()
  const disconnect = vi.fn()
  const observerOptions = vi.fn()

  const firstToken = {
    id: 'eth',
    chainId: 1,
    address: '0x0000000000000000000000000000000000000000',
    name: 'Ether',
    symbol: 'ETH',
    decimals: 18,
    approvalStatus: 'APPROVED',
    logoUrl: null,
  } satisfies GlobalSearchResult['tokens'][number]
  const firstPage: GlobalSearchResult = { tokens: [firstToken], pools: [] }
  const state = {
    data: { pages: [firstPage] },
    isPending: false,
    isError: false,
    isFetching: false,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    hasNextPage: true,
    fetchNextPage,
    refetch: vi.fn(),
  }

  let container: HTMLDivElement
  let root: Root
  let intersect: (visible: boolean) => void

  function render(overrides: Partial<typeof state> = {}): void {
    useGlobalSearch.mockReturnValue({ ...state, ...overrides })
    act(() =>
      root.render(
        <SearchResults
          query="eth"
          chainId={undefined}
          type="ALL"
          enabled
          resultListId="search-results"
          onClearHighlight={vi.fn()}
          onNavigate={vi.fn()}
        />,
      ),
    )
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(
          callback: (
            entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[],
          ) => void,
          options: IntersectionObserverInit,
        ) {
          intersect = (visible) => callback([{ isIntersecting: visible }])
          observerOptions(options)
        }

        observe = observe
        disconnect = disconnect
      },
    )
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  it('loads visible pages in the results viewport without a load button', () => {
    render()

    const viewport = container.querySelector('.overflow-y-auto')
    const sentinel = viewport?.querySelector('[aria-hidden="true"]')
    expect(viewport).toBeInstanceOf(HTMLElement)
    expect(sentinel).toBeInstanceOf(HTMLElement)
    expect(observerOptions).toHaveBeenCalledWith({
      root: viewport,
      rootMargin: '0px 0px 64px 0px',
    })
    expect(observe).toHaveBeenCalledWith(sentinel)
    expect(container.querySelector('button')).toBeNull()

    act(() => intersect(false))
    expect(fetchNextPage).not.toHaveBeenCalled()
    act(() => intersect(true))
    expect(fetchNextPage).toHaveBeenCalledWith({ cancelRefetch: false })
    expect(disconnect).toHaveBeenCalledOnce()

    render({ isFetching: true, isFetchingNextPage: true })
    expect(observe).toHaveBeenCalledOnce()
    const nextPage = {
      tokens: [
        firstToken,
        { ...firstToken, id: 'weth', name: 'Wrapped Ether' },
      ],
      pools: [],
    }
    render({ data: { pages: [nextPage] } })
    expect(observe).toHaveBeenCalledTimes(2)
    act(() => intersect(true))
    expect(fetchNextPage).toHaveBeenCalledTimes(2)
  })

  it('keeps results and pauses observation after a failed page until retry', () => {
    render()
    render({ isError: true, isFetchNextPageError: true })

    expect(disconnect).toHaveBeenCalledOnce()
    expect(observe).toHaveBeenCalledOnce()
    expect(fetchNextPage).not.toHaveBeenCalled()
    expect(container.querySelector('li')?.textContent).toBe('Ether')

    const retry = container.querySelector('button')
    expect(retry?.textContent).toBe('Retry loading more')
    act(() => retry?.click())
    expect(fetchNextPage).toHaveBeenCalledOnce()
  })
})
