/** @vitest-environment jsdom */

import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useSearchKeyboardNavigation } from './search-keyboard-navigation'

let container: HTMLDivElement
let root: Root
const scrollIntoView = vi.fn()

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  scrollIntoView.mockClear()
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

interface SearchFixtureProps {
  resultNames: string[]
  onOpen?: (name: string) => void
}

function SearchFixture({
  resultNames,
  onOpen,
}: SearchFixtureProps): ReactElement {
  const {
    resultListId,
    highlightedResultId,
    clearHighlight,
    handleSearchKeyDown,
  } = useSearchKeyboardNavigation()

  return (
    <div role="dialog" aria-label="Global search">
      <input
        type="search"
        aria-label="Search"
        aria-controls={highlightedResultId ? resultListId : undefined}
        aria-activedescendant={highlightedResultId}
        defaultValue="Sushi"
        onChange={clearHighlight}
        onKeyDown={handleSearchKeyDown}
      />
      <button type="button" id="network">
        Select network
      </button>
      <div id={resultListId} role="grid" aria-label="Search results">
        {resultNames.map((name) => (
          <div role="row" tabIndex={-1} key={name}>
            <div role="gridcell" tabIndex={-1}>
              <a
                href={`/${name}`}
                id={`${resultListId}-${name}`}
                data-search-result=""
                onClick={(event) => {
                  event.preventDefault()
                  onOpen?.(name)
                }}
              >
                {name}
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function render(props: SearchFixtureProps): void {
  act(() => {
    root.render(<SearchFixture {...props} />)
  })

  for (const element of container.querySelectorAll<HTMLElement>('input, a')) {
    element.scrollIntoView = scrollIntoView
  }
}

function press(
  target: HTMLElement,
  key: string,
  options?: KeyboardEventInit,
): boolean {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...options,
  })
  act(() => {
    target.dispatchEvent(event)
  })
  return event.defaultPrevented
}

it('highlights and opens results without taking focus or moving the caret', () => {
  const onOpen = vi.fn()
  render({ resultNames: ['token', 'pool'], onOpen })
  const input = container.querySelector('input')!
  const token = container.querySelector<HTMLAnchorElement>('a[href="/token"]')!
  const pool = container.querySelector<HTMLAnchorElement>('a[href="/pool"]')!

  input.focus()
  input.setSelectionRange(1, 3)
  expect(press(input, 'ArrowDown')).toBe(true)
  expect(input.getAttribute('aria-activedescendant')).toBe(token.id)
  expect(scrollIntoView).toHaveBeenLastCalledWith({
    block: 'nearest',
    inline: 'nearest',
  })
  expect(press(input, 'ArrowDown')).toBe(true)
  expect(input.getAttribute('aria-activedescendant')).toBe(pool.id)
  expect(press(input, 'Enter')).toBe(true)
  expect(onOpen).toHaveBeenCalledExactlyOnceWith('pool')
  expect(press(input, 'ArrowUp')).toBe(true)
  expect(input.getAttribute('aria-activedescendant')).toBe(token.id)
  expect(press(input, 'ArrowUp')).toBe(true)
  expect(input.getAttribute('aria-activedescendant')).toBeNull()
  expect(document.activeElement).toBe(input)
  expect([input.selectionStart, input.selectionEnd]).toEqual([1, 3])
})

it('leaves other controls, modified arrows, and empty results alone', () => {
  render({ resultNames: [] })
  const input = container.querySelector('input')!
  input.focus()
  expect(press(input, 'ArrowDown')).toBe(false)
  expect(document.activeElement).toBe(input)

  render({ resultNames: ['token'] })
  for (const options of [
    { altKey: true },
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { isComposing: true },
  ]) {
    expect(press(input, 'ArrowDown', options)).toBe(false)
  }
  expect(document.activeElement).toBe(input)

  const network = container.querySelector<HTMLButtonElement>('#network')!
  network.focus()
  expect(press(network, 'ArrowDown')).toBe(false)
  expect(document.activeElement).toBe(network)
  expect(scrollIntoView).not.toHaveBeenCalled()
})

it('preserves the highlight at the end and advances when results are appended', () => {
  render({ resultNames: ['token'] })
  const input = container.querySelector('input')!
  const token = container.querySelector('a')!
  input.focus()
  input.setSelectionRange(1, 3)

  expect(press(input, 'ArrowDown')).toBe(true)
  expect(press(input, 'ArrowDown', { repeat: true })).toBe(true)
  expect(input.getAttribute('aria-activedescendant')).toBe(token.id)
  expect(document.activeElement).toBe(input)
  expect([input.selectionStart, input.selectionEnd]).toEqual([1, 3])
  expect(scrollIntoView).toHaveBeenCalledTimes(2)
  expect(scrollIntoView.mock.contexts.at(-1)).toBe(token)

  render({ resultNames: ['token', 'pool'] })
  expect(press(input, 'ArrowDown')).toBe(true)
  const pool = container.querySelector('a[href="/pool"]')
  expect(input.getAttribute('aria-activedescendant')).toBe(pool?.id)
  expect(scrollIntoView.mock.contexts.at(-1)).toBe(pool)
  expect(document.activeElement).toBe(input)
})

it('clears the highlight when editing and avoids opening a stale result', () => {
  const onOpen = vi.fn()
  render({ resultNames: ['token'], onOpen })
  const input = container.querySelector('input')!
  input.focus()
  expect(press(input, 'ArrowDown')).toBe(true)

  act(() => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )?.set?.call(input, 'Sushix')
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
  })

  expect(input.value).toBe('Sushix')
  expect(input.getAttribute('aria-activedescendant')).toBeNull()
  expect(press(input, 'Enter')).toBe(false)
  expect(onOpen).not.toHaveBeenCalled()
})
