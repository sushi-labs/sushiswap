import { Popover, PopoverContent, PopoverTrigger } from '@sushiswap/ui'
import {
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'

export function InsightPopover({
  label,
  trigger,
  className,
  children,
}: {
  label: string
  trigger: ReactNode
  className: string
  children: ReactNode
}): ReactNode {
  const [open, setOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  function openOnHover(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return
    clearTimeout(closeTimer.current)
    setOpen(true)
  }

  function closeAfterHover(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return
    clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setOpen(false), 200)
  }

  function changeOpen(nextOpen: boolean): void {
    clearTimeout(closeTimer.current)
    setOpen(nextOpen)
  }

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`cursor-help underline decoration-dotted underline-offset-4 ${className}`}
          onPointerEnter={openOnHover}
          onPointerLeave={closeAfterHover}
          onClick={(event) => {
            if (
              'pointerType' in event.nativeEvent &&
              event.nativeEvent.pointerType === 'mouse'
            ) {
              event.preventDefault()
            }
          }}
        >
          {trigger}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        aria-label={label}
        className="!w-96 !p-0 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain text-left text-sm !shadow-xl black:!bg-black"
        onPointerEnter={openOnHover}
        onPointerLeave={closeAfterHover}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}

export function Detail({
  label,
  children,
}: {
  label: string
  children: ReactNode
}): ReactNode {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </>
  )
}
