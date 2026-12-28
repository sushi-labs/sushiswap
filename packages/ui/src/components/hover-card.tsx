'use client'

import * as HoverCardPrimitive from '@radix-ui/react-hover-card'
import classNames from 'classnames'
import type * as React from 'react'
import { useUIAppearance } from '../ui-appearance'

function HoverCard({
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Root>) {
  return <HoverCardPrimitive.Root data-slot="hover-card" {...props} />
}
function HoverCardTrigger({
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Trigger>) {
  return (
    <HoverCardPrimitive.Trigger data-slot="hover-card-trigger" {...props} />
  )
}

function HoverCardContent({
  className,
  align = 'center',
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Content>) {
  const appearance = useUIAppearance()
  return (
    <HoverCardPrimitive.Portal data-slot="hover-card-portal">
      <HoverCardPrimitive.Content
        data-slot="hover-card-content"
        data-ui-appearance={appearance === 'perps' ? appearance : undefined}
        align={align}
        sideOffset={sideOffset}
        className={classNames(
          'border border-accent z-50 overflow-hidden p-4 text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
          appearance === 'perps'
            ? 'rounded-xl paper bg-white/50 dark:bg-slate-800/50 shadow-md'
            : 'rounded-2xl bg-background shadow-sm',
          // Dialogs disable pointer events on the body where cards are portaled.
          'has-[a[href]]:pointer-events-auto black:bg-black/50',
          className,
        )}
        {...props}
      />
    </HoverCardPrimitive.Portal>
  )
}

export { HoverCard, HoverCardContent, HoverCardPrimitive, HoverCardTrigger }
