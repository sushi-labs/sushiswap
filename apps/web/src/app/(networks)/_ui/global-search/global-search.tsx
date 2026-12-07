'use client'

import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { Dialog, DialogContent, DialogTrigger, IconButton } from '@sushiswap/ui'
import { type ReactElement, useEffect, useState } from 'react'
import { SearchPanel } from './search-panel'

export function GlobalSearch(): ReactElement {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent): void {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.altKey ||
        event.shiftKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'k'
      ) {
        return
      }

      event.preventDefault()
      setOpen(true)
    }

    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <IconButton
          name="Search tokens and pools"
          aria-keyshortcuts="Meta+K Control+K"
          icon={MagnifyingGlassIcon}
          variant="outline"
          size="sm"
          className="shrink-0 text-muted-foreground"
        />
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        hideClose
        className="!flex max-h-[90dvh] !max-w-none flex-col !gap-0 !overflow-hidden !p-0 md:!max-w-[575px]"
      >
        <SearchPanel onNavigate={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
