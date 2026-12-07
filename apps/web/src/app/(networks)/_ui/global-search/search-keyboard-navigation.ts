import { type KeyboardEvent, useCallback, useId, useState } from 'react'

interface SearchKeyboardNavigation {
  resultListId: string
  highlightedResultId: string | undefined
  clearHighlight: () => void
  handleSearchKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
}

export function useSearchKeyboardNavigation(): SearchKeyboardNavigation {
  const resultListId = useId()
  const [highlightedResultId, setHighlightedResultId] = useState<string>()
  const clearHighlight = useCallback(
    () => setHighlightedResultId(undefined),
    [],
  )

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    const { key, currentTarget: input } = event
    if (
      (key !== 'ArrowUp' && key !== 'ArrowDown' && key !== 'Enter') ||
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return
    }

    const list = input.ownerDocument.getElementById(resultListId)
    if (!list) return

    const links = Array.from(
      list.querySelectorAll<HTMLAnchorElement>('a[data-search-result]'),
    )
    if (!links.length) return

    const activeIndex = links.findIndex(
      (link) => link.id === highlightedResultId,
    )
    if (key === 'Enter') {
      if (activeIndex !== -1) {
        event.preventDefault()
        if (!event.repeat) links[activeIndex]?.click()
      }
      return
    }

    event.preventDefault()
    const down = key === 'ArrowDown'
    const nextIndex =
      activeIndex === -1 && !down
        ? links.length - 1
        : activeIndex + (down ? 1 : -1)
    const next = links[Math.min(nextIndex, links.length - 1)]

    if (next) {
      setHighlightedResultId(next.id)
      next.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    } else if (nextIndex === -1) {
      clearHighlight()
    }
  }

  return {
    resultListId,
    highlightedResultId,
    clearHighlight,
    handleSearchKeyDown,
  }
}
