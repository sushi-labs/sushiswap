import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

export function usePortfolioTabs(): {
  tab: string
  setTab(value: string): void
  openTab(value: string): void
  activePanel: RefObject<HTMLDivElement | null>
} {
  const [tab, setTab] = useState('overview')
  const activePanel = useRef<HTMLDivElement>(null)
  const focusTab = useRef<string | null>(null)

  function openTab(value: string): void {
    focusTab.current = value
    setTab(value)
    window.scrollTo({ top: 0 })
  }

  useLayoutEffect(() => {
    // Next.js keeps the page mounted and cleans up effects when it hides it.
    return () => {
      focusTab.current = null
      setTab('overview')
    }
  }, [])

  useEffect(() => {
    if (focusTab.current !== tab) return

    const frame = requestAnimationFrame(() => {
      focusTab.current = null
      activePanel.current?.focus({ preventScroll: true })
    })

    return () => cancelAnimationFrame(frame)
  }, [tab])

  return { tab, setTab, openTab, activePanel }
}
