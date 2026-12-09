import {
  getTerminalTrades,
  type TerminalPoolKey,
  type TerminalTrades,
} from '@sushiswap/graph-client/data-api'
import { useQueryClient } from '@tanstack/react-query'
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react'
import { followTerminalStream } from '../../../_lib/stream'
import { terminalMarketQueryKey } from '../market/use-terminal-market'
import {
  applyTradeBatch,
  identity,
  type LiveTradeSnapshot,
  newestFirst,
  replaceTradeSnapshot,
} from './trade-batch'

export function useLiveTrades(pool: TerminalPoolKey, initial: TerminalTrades) {
  const [snapshot, setSnapshot] = useState<LiveTradeSnapshot>(initial)
  const [live, setLive] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const version = useRef(0)
  const [visible, setVisible] = useState(50)
  const client = useQueryClient()
  // The page this hook last started from, and trades inserted since its
  // newest snapshot; both outlive effect re-runs.
  const applied = useRef<TerminalTrades | null>(null)
  const insertedSinceSnapshot = useRef(0)
  const current = useEffectEvent(() => snapshot)

  useEffect(() => {
    // A hidden route (Next keeps recent ones in <Activity>) re-runs this
    // effect with the page it first rendered; resume the tape it still holds
    // instead of replaying from that page's cursor.
    let start: LiveTradeSnapshot = current()
    if (applied.current !== initial) {
      applied.current = initial
      insertedSinceSnapshot.current = 0
      start = initial
      setSnapshot(initial)
      setVisible(50)
    }

    setError(false)
    setPending(false)

    const stop = followTerminalStream({
      kind: 'trade',
      input: { pool },
      initial: start,
      replace: (page) => {
        insertedSinceSnapshot.current = 0
        version.current++
        setVisible(50)
        const receivedAt = Date.now()
        setSnapshot((prev) => replaceTradeSnapshot(prev, page, receivedAt))
      },
      status: setLive,
      onReset: () => {
        version.current++
        void client.invalidateQueries({
          queryKey: terminalMarketQueryKey(pool),
        })
      },
      update: (delta) => {
        // Rebase a long-running tape at a fresh cursor before its retained history grows unbounded.
        insertedSinceSnapshot.current += delta.inserted.length
        if (insertedSinceSnapshot.current > 2000)
          throw new Error('Refresh trade window')
        if (delta.corrected.length) version.current++
        const receivedAt = Date.now()
        setSnapshot((prev) => applyTradeBatch(prev, delta, receivedAt))
      },
    })
    return () => {
      version.current++
      stop()
    }
  }, [pool, initial, client])

  const more = useCallback(async () => {
    if (visible < snapshot.nodes.length) {
      setVisible((n) => n + 50)
      return
    }
    const after = snapshot.endCursor
    if (!after || pending) return
    const epoch = version.current
    setPending(true)
    setError(false)
    try {
      const page = await getTerminalTrades({ input: { pool, after } })
      if (epoch !== version.current) return
      setVisible((n) => n + 50)
      setSnapshot((prev) => {
        const byId = new Map(prev.nodes.map((row) => [identity(row), row]))
        for (const row of page.nodes)
          if (!byId.has(identity(row))) byId.set(identity(row), row)

        return {
          ...prev,
          nodes: [...byId.values()].sort(newestFirst),
          endCursor: page.endCursor,
          hasMore: page.hasMore,
        }
      })
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }, [pending, pool, snapshot, visible])

  const latestPriced = useMemo(
    () => ({
      token0: snapshot.nodes.find((trade) => trade.price0Usd !== null),
      token1: snapshot.nodes.find((trade) => trade.price1Usd !== null),
    }),
    [snapshot.nodes],
  )

  return useMemo(
    () => ({
      snapshot: {
        ...snapshot,
        nodes: snapshot.nodes.slice(0, visible),
        hasMore: visible < snapshot.nodes.length || snapshot.hasMore,
      },
      live,
      pending,
      error,
      more,
      latestPriced,
    }),
    [snapshot, visible, live, pending, error, more, latestPriced],
  )
}
