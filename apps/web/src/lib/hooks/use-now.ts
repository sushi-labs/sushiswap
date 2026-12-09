'use client'

import { useEffect, useState } from 'react'

/**
 * Wall-clock time that re-renders on an interval, for relative timestamps.
 * It starts at `anchorMs`, a value the server and client agree on, so the
 * first render hydrates identically; the clock is read only after mount.
 */
export function useNow(anchorMs: number, intervalMs = 1000): number {
  const [now, setNow] = useState(anchorMs)
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
