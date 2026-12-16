import { SUSHI_DATA_API_HOST } from 'src/lib/constants'

import {
  type StreamInput,
  type StreamKind,
  type StreamSnapshot,
  type StreamUpdate,
  terminalStreams,
} from './stream-sources'

/** Reopen from a new snapshot after a replay reset. Native EventSource resumes
 * transient disconnects with Last-Event-ID. A closed source needs a new read. */
export function followTerminalStream<K extends StreamKind>({
  kind,
  input,
  initial,
  replace,
  update,
  status,
  onReset,
}: {
  kind: K
  input: StreamInput<NoInfer<K>>
  initial: StreamSnapshot<NoInfer<K>>
  replace: (snapshot: StreamSnapshot<NoInfer<K>>) => void
  update: (payload: StreamUpdate<NoInfer<K>>) => void
  status?: (connected: boolean) => void
  onReset?: () => void
}): () => void {
  const descriptor = terminalStreams[kind]
  let closed = false
  let source: EventSource | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  function recover() {
    source?.close()
    source = undefined
    status?.(false)
    onReset?.()
    let attempts = 0
    async function refresh() {
      try {
        const snapshot = await descriptor.read(input)
        if (closed) return
        replace(snapshot)
        connect(snapshot)
      } catch {
        if (!closed)
          timer = setTimeout(
            refresh,
            Math.min(30000, 1000 * 2 ** attempts++) + Math.random() * 500,
          )
      }
    }
    void refresh()
  }
  function connect(snapshot: StreamSnapshot<K>) {
    if (closed) return
    if (!snapshot?.streamCursor) {
      if (descriptor.retryWithoutCursorMs !== undefined) {
        timer = setTimeout(recover, descriptor.retryWithoutCursorMs)
      }
      return
    }
    const url = new URL(
      `/stream/terminal/${descriptor.path}`,
      SUSHI_DATA_API_HOST,
    )
    url.search = new URLSearchParams({
      ...descriptor.query(input),
      cursor: snapshot.streamCursor,
    }).toString()
    const next = new EventSource(url)
    source = next
    next.onopen = () => {
      if (source === next) status?.(true)
    }
    next.onerror = () => {
      if (source !== next) return
      status?.(false)
      if (next.readyState === EventSource.CLOSED) recover()
    }
    next.addEventListener(`${kind}.update`, (event) => {
      if (source !== next) return
      try {
        update(descriptor.decode(JSON.parse(event.data)))
      } catch {
        recover()
      }
    })
    next.addEventListener(`${kind}.reset`, () => {
      if (source === next) recover()
    })
  }
  connect(initial)
  return () => {
    closed = true
    source?.close()
    source = undefined
    clearTimeout(timer)
  }
}
