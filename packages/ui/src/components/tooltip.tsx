'use client'

import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import classNames from 'classnames'
import * as React from 'react'
import { useUIAppearance } from '../ui-appearance'

const TooltipProvider = TooltipPrimitive.Provider

const Tooltip = TooltipPrimitive.Root

const TooltipTrigger = TooltipPrimitive.Trigger

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 4, ...props }, ref) => {
  const appearance = useUIAppearance()
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-ui-appearance={appearance === 'perps' ? appearance : undefined}
        ref={ref}
        sideOffset={sideOffset}
        className={classNames(
          'border border-accent font-medium z-50 overflow-hidden rounded-xl px-3 py-1.5 text-xs shadow-md animate-in fade-in-50 data-[side=bottom]:slide-in-from-top-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1 data-[side=top]:slide-in-from-bottom-1',
          appearance === 'perps'
            ? 'paper text-gray-900 bg-white/50 dark:text-slate-400 dark:bg-slate-950'
            : '!bg-secondary',
          'black:text-primary black:bg-secondary',
          className,
        )}
        {...props}
      />
    </TooltipPrimitive.Portal>
  )
})
TooltipContent.displayName = TooltipPrimitive.Content.displayName

export {
  Tooltip,
  TooltipContent,
  TooltipPrimitive,
  TooltipProvider,
  TooltipTrigger,
}
